#!/usr/bin/env python3
"""Export an anonymized BigQuery aggregate cube for the static dashboard."""

from __future__ import annotations

import argparse
import json
import os
import re
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path
from typing import Any

from google.cloud import bigquery

DEFAULT_PROJECT = "bazari-analytics"
DEFAULT_DATASET = "marts"
DEFAULT_ML_DATASET = "ml"
DEFAULT_OUTPUT = Path(__file__).resolve().parents[1] / "frontend" / "public" / "data" / "dashboard.json"
IDENTIFIER_RE = re.compile(r"^[A-Za-z0-9_-]+$")
CUBE_COLUMNS = {
    "orders": {
        "month", "state", "category", "order_status", "payment_type", "payment_installments",
        "order_count", "customer_count", "item_price_amount", "freight_value_amount", "Record Count",
    },
    "deliveries": {
        "month", "state", "category", "distance_band", "order_count",
        "delivered_order_count", "delayed_order_count", "total_delay_days", "total_freight_amount",
        "freight_order_count", "total_distance_km", "distance_order_count", "Record Count",
    },
    "seller_delay_rates": {"period", "state", "category", "active_sellers", "delayed_sellers"},
    "customer_repurchase": {
        "period", "state", "category", "customers", "category_repeat_customers", "repeat_customers",
        "avg_orders_per_category", "avg_orders_per_customer", "Record Count",
    },
    "customer_value": {
        "period", "state", "category", "rfm_segment", "customers", "total_orders", "total_spent",
    },
    "customer_frequency": {"period", "state", "category", "bucket", "customers"},
    "flow": {"month", "filter_state", "state", "category", "side", "order_count"},
    "sellers": {"period", "state", "category", "sellers"},
    "seller_dimension": {"state", "city", "sellers", "Record Count"},
    "customers": {"state", "customers", "Record Count"},
    "products": {
        "category", "products", "avg_weight_g", "avg_length_cm", "avg_height_cm",
        "avg_width_cm", "Record Count",
    },
}
MODEL_COLUMNS = {
    "customer_segments_ltv": {
        "rfm_segment", "clientes", "pct_base", "pct_receita", "ticket_mediano_pedido",
        "taxa_retorno", "ltv_6m_por_cliente", "valor_futuro_6m_segmento", "frase", "acao",
        "uplift_premissa", "impacto_estimado_brl", "data_referencia",
    },
    "delay_feature_importance": {"feature_rank", "feature", "queda_roc_auc"},
    "delay_risk_by_region": {
        "tipo_agrupamento", "grupo", "pedidos", "atrasos_observados", "taxa_atraso_observada",
        "pct_pedidos_com_alerta", "precisao_alertas", "volume_suficiente", "limiar_decisao",
    },
}


def _validate_identifier(value: str, label: str) -> str:
    if not IDENTIFIER_RE.fullmatch(value):
        raise ValueError(f"{label} inválido: use apenas letras, números, '_' ou '-'.")
    return value


def _table(project: str, dataset: str, name: str) -> str:
    return f"`{project}.{dataset}.{name}`"


def build_queries(project: str, dataset: str) -> dict[str, str]:
    """Return privacy-safe aggregate queries with state/category/month rollups."""
    orders = _table(project, dataset, "fct_bazari__orders")
    customers = _table(project, dataset, "dim_bazari__customers")
    products = _table(project, dataset, "dim_bazari__products")
    deliveries = _table(project, dataset, "fct_bazari__deliveries")
    sellers = _table(project, dataset, "dim_bazari__sellers")
    repurchase = _table(project, dataset, "agg_bazari__customer_product_repurchase")
    customer_value = _table(project, dataset, "fct_bazari__customer_value")
    period_orders_cte = f"""
        base_orders AS (
            SELECT
                o.order_id,
                o.customer_unique_id,
                o.seller_id,
                o.order_status,
                o.purchased_at,
                o.item_price_amount,
                o.freight_value_amount,
                COALESCE(c.state, 'unknown') AS state,
                COALESCE(p.category_name, 'unknown') AS category
            FROM {orders} AS o
            LEFT JOIN {customers} AS c USING (customer_unique_id)
            LEFT JOIN {products} AS p USING (product_id)
        ),
        reference_date AS (
            SELECT MAX(DATE(purchased_at)) AS max_date
            FROM base_orders
        ),
        period_orders AS (
            SELECT 'all' AS period, base_orders.*
            FROM base_orders
            UNION ALL
            SELECT CAST(EXTRACT(YEAR FROM DATE(purchased_at)) AS STRING), base_orders.*
            FROM base_orders
            UNION ALL
            SELECT 'last-12m', base_orders.*
            FROM base_orders
            CROSS JOIN reference_date
            WHERE DATE(purchased_at) BETWEEN
                DATE_SUB(DATE_TRUNC(max_date, MONTH), INTERVAL 11 MONTH) AND max_date
            UNION ALL
            SELECT 'previous-12m', base_orders.*
            FROM base_orders
            CROSS JOIN reference_date
            WHERE DATE(purchased_at) >= DATE_SUB(DATE_TRUNC(max_date, MONTH), INTERVAL 23 MONTH)
                AND DATE(purchased_at) < DATE_SUB(DATE_TRUNC(max_date, MONTH), INTERVAL 11 MONTH)
        )
    """
    customer_rollups_ctes = f"""
        {period_orders_cte},
        delivered AS (
            SELECT *
            FROM period_orders
            WHERE order_status = 'delivered'
        ),
        customer_rollups AS (
            SELECT period, state, category, customer_unique_id, COUNT(DISTINCT order_id) AS order_count
            FROM delivered
            GROUP BY period, state, category, customer_unique_id
            UNION ALL
            SELECT period, state, 'ALL', customer_unique_id, COUNT(DISTINCT order_id)
            FROM delivered
            GROUP BY period, state, customer_unique_id
            UNION ALL
            SELECT period, 'ALL', category, customer_unique_id, COUNT(DISTINCT order_id)
            FROM delivered
            GROUP BY period, category, customer_unique_id
            UNION ALL
            SELECT period, 'ALL', 'ALL', customer_unique_id, COUNT(DISTINCT order_id)
            FROM delivered
            GROUP BY period, customer_unique_id
        )
    """

    return {
        "orders": f"""
            WITH base AS (
                SELECT
                    FORMAT_DATE('%Y-%m', DATE(o.purchased_at)) AS month,
                    c.state AS state,
                    p.category_name AS category,
                    o.order_id,
                    o.customer_unique_id,
                    o.order_status,
                    o.payment_type,
                    o.payment_installments,
                    o.item_price_amount,
                    o.freight_value_amount
                FROM {orders} AS o
                LEFT JOIN {customers} AS c USING (customer_unique_id)
                LEFT JOIN {products} AS p USING (product_id)
            )
            SELECT
                IF(GROUPING(b.month) = 1, 'ALL', b.month) AS month,
                IF(GROUPING(b.state) = 1, 'ALL', COALESCE(b.state, 'unknown')) AS state,
                IF(GROUPING(b.category) = 1, 'ALL', COALESCE(b.category, 'unknown')) AS category,
                IFNULL(b.order_status, 'unknown') AS order_status,
                IFNULL(b.payment_type, 'unknown') AS payment_type,
                b.payment_installments,
                COUNT(DISTINCT b.order_id) AS order_count,
                COUNT(DISTINCT b.customer_unique_id) AS customer_count,
                SUM(b.item_price_amount) AS item_price_amount,
                SUM(b.freight_value_amount) AS freight_value_amount,
                COUNT(*) AS `Record Count`
            FROM base AS b
            GROUP BY GROUPING SETS (
                (b.month, b.state, b.category, b.order_status, b.payment_type, b.payment_installments),
                (b.month, b.state, b.order_status, b.payment_type, b.payment_installments),
                (b.month, b.category, b.order_status, b.payment_type, b.payment_installments),
                (b.month, b.order_status, b.payment_type, b.payment_installments)
            )
        """,
        "deliveries": f"""
            WITH order_months AS (
                SELECT order_id, FORMAT_DATE('%Y-%m', DATE(MIN(purchased_at))) AS month
                FROM {orders}
                GROUP BY order_id
            ),
            order_categories AS (
                SELECT DISTINCT order_id, category_name AS category
                FROM {orders} AS o
                LEFT JOIN {products} AS p USING (product_id)
            ),
            base AS (
                SELECT
                    COALESCE(om.month, 'ALL') AS month,
                    COALESCE(d.customer_state, 'unknown') AS state,
                    d.order_id,
                    d.is_delayed,
                    d.delivery_delay_days,
                    d.distance_km_amount,
                    d.total_freight_amount,
                    CASE
                        WHEN d.distance_km_amount IS NULL THEN 'unknown'
                        WHEN d.distance_km_amount <= 100 THEN '0-100'
                        WHEN d.distance_km_amount <= 500 THEN '101-500'
                        WHEN d.distance_km_amount <= 1000 THEN '501-1000'
                        WHEN d.distance_km_amount <= 2000 THEN '1001-2000'
                        ELSE '2000+'
                    END AS distance_band
                FROM {deliveries} AS d
                LEFT JOIN order_months AS om USING (order_id)
            ),
            cube_rows AS (
                SELECT b.*, COALESCE(oc.category, 'unknown') AS category
                FROM base AS b
                JOIN order_categories AS oc USING (order_id)
                UNION ALL
                SELECT b.*, 'ALL' AS category
                FROM base AS b
                UNION ALL
                SELECT b.* REPLACE ('ALL' AS state), COALESCE(oc.category, 'unknown') AS category
                FROM base AS b
                JOIN order_categories AS oc USING (order_id)
                UNION ALL
                SELECT b.* REPLACE ('ALL' AS state), 'ALL' AS category
                FROM base AS b
            )
            SELECT
                month,
                state,
                category,
                distance_band,
                COUNT(DISTINCT order_id) AS order_count,
                COUNTIF(is_delayed IS NOT NULL) AS delivered_order_count,
                COUNTIF(is_delayed) AS delayed_order_count,
                SUM(IF(is_delayed, delivery_delay_days, 0)) AS total_delay_days,
                SUM(total_freight_amount) AS total_freight_amount,
                COUNT(total_freight_amount) AS freight_order_count,
                SUM(distance_km_amount) AS total_distance_km,
                COUNT(distance_km_amount) AS distance_order_count,
                COUNT(*) AS `Record Count`
            FROM cube_rows
            GROUP BY month, state, category, distance_band
        """,
        "seller_delay_rates": f"""
            WITH order_dates AS (
                SELECT order_id, MIN(DATE(purchased_at)) AS purchase_date
                FROM {orders}
                GROUP BY order_id
            ),
            order_categories AS (
                SELECT DISTINCT order_id, COALESCE(p.category_name, 'unknown') AS category
                FROM {orders} AS o
                LEFT JOIN {products} AS p USING (product_id)
            ),
            reference_date AS (
                SELECT MAX(purchase_date) AS max_date
                FROM order_dates
            ),
            delivered AS (
                SELECT
                    d.seller_id,
                    d.is_delayed,
                    COALESCE(d.customer_state, 'unknown') AS state,
                    oc.category,
                    od.purchase_date
                FROM {deliveries} AS d
                JOIN order_dates AS od USING (order_id)
                JOIN order_categories AS oc USING (order_id)
                WHERE d.is_delayed IS NOT NULL
            ),
            period_rows AS (
                SELECT 'all' AS period, delivered.*
                FROM delivered
                UNION ALL
                SELECT CAST(EXTRACT(YEAR FROM purchase_date) AS STRING), delivered.*
                FROM delivered
                UNION ALL
                SELECT 'last-12m', delivered.*
                FROM delivered
                CROSS JOIN reference_date
                WHERE purchase_date BETWEEN
                    DATE_SUB(DATE_TRUNC(max_date, MONTH), INTERVAL 11 MONTH) AND max_date
                UNION ALL
                SELECT 'previous-12m', delivered.*
                FROM delivered
                CROSS JOIN reference_date
                WHERE purchase_date >= DATE_SUB(DATE_TRUNC(max_date, MONTH), INTERVAL 23 MONTH)
                    AND purchase_date < DATE_SUB(DATE_TRUNC(max_date, MONTH), INTERVAL 11 MONTH)
            )
            SELECT
                r.period,
                IF(GROUPING(r.state) = 1, 'ALL', r.state) AS state,
                IF(GROUPING(r.category) = 1, 'ALL', r.category) AS category,
                COUNT(DISTINCT r.seller_id) AS active_sellers,
                COUNT(DISTINCT IF(r.is_delayed, r.seller_id, NULL)) AS delayed_sellers
            FROM period_rows AS r
            GROUP BY GROUPING SETS (
                (r.period, r.state, r.category),
                (r.period, r.state),
                (r.period, r.category),
                (r.period)
            )
        """,
        "customer_repurchase": f"""
            WITH {customer_rollups_ctes},
            all_time AS (
                SELECT
                    c.state AS state,
                    r.category_name AS category,
                    r.customer_unique_id,
                    r.has_category_repurchase,
                    r.has_customer_repurchase,
                    r.pedidos_categoria_qt,
                    r.pedidos_cliente_qt
                FROM {repurchase} AS r
                LEFT JOIN {customers} AS c USING (customer_unique_id)
            ),
            all_time_aggregates AS (
                SELECT
                    'all' AS period,
                    IF(GROUPING(a.state) = 1, 'ALL', COALESCE(a.state, 'unknown')) AS state,
                    IF(GROUPING(a.category) = 1, 'ALL', COALESCE(a.category, 'unknown')) AS category,
                    COUNT(DISTINCT a.customer_unique_id) AS customers,
                    COUNT(DISTINCT IF(a.has_category_repurchase, a.customer_unique_id, NULL)) AS category_repeat_customers,
                    COUNT(DISTINCT IF(a.has_customer_repurchase, a.customer_unique_id, NULL)) AS repeat_customers,
                    AVG(a.pedidos_categoria_qt) AS avg_orders_per_category,
                    AVG(a.pedidos_cliente_qt) AS avg_orders_per_customer,
                    COUNT(*) AS `Record Count`
                FROM all_time AS a
                GROUP BY GROUPING SETS ((a.state, a.category), (a.state), (a.category), ())
            ),
            selected_periods AS (
                SELECT
                    period,
                    state,
                    category,
                    COUNT(*) AS customers,
                    COUNTIF(order_count > 1) AS category_repeat_customers,
                    COUNTIF(order_count > 1) AS repeat_customers,
                    AVG(order_count) AS avg_orders_per_category,
                    AVG(order_count) AS avg_orders_per_customer,
                    COUNT(*) AS `Record Count`
                FROM customer_rollups
                WHERE period != 'all'
                GROUP BY period, state, category
            )
            SELECT
                period,
                state,
                category,
                customers,
                category_repeat_customers,
                repeat_customers,
                avg_orders_per_category,
                avg_orders_per_customer,
                `Record Count`
            FROM all_time_aggregates
            UNION ALL
            SELECT period, state, category, customers, category_repeat_customers,
                repeat_customers, avg_orders_per_category, avg_orders_per_customer, `Record Count`
            FROM selected_periods
        """,
        "customer_value": f"""
            WITH {period_orders_cte},
            activity_rollups AS (
                SELECT
                    period,
                    state,
                    category,
                    customer_unique_id,
                    COUNT(DISTINCT order_id) AS total_orders,
                    SUM(item_price_amount + freight_value_amount) AS total_spent
                FROM period_orders
                WHERE order_status NOT IN ('canceled', 'unavailable')
                GROUP BY period, state, category, customer_unique_id
                UNION ALL
                SELECT period, state, 'ALL', customer_unique_id,
                    COUNT(DISTINCT order_id), SUM(item_price_amount + freight_value_amount)
                FROM period_orders
                WHERE order_status NOT IN ('canceled', 'unavailable')
                GROUP BY period, state, customer_unique_id
                UNION ALL
                SELECT period, 'ALL', category, customer_unique_id,
                    COUNT(DISTINCT order_id), SUM(item_price_amount + freight_value_amount)
                FROM period_orders
                WHERE order_status NOT IN ('canceled', 'unavailable')
                GROUP BY period, category, customer_unique_id
                UNION ALL
                SELECT period, 'ALL', 'ALL', customer_unique_id,
                    COUNT(DISTINCT order_id), SUM(item_price_amount + freight_value_amount)
                FROM period_orders
                WHERE order_status NOT IN ('canceled', 'unavailable')
                GROUP BY period, customer_unique_id
            )
            SELECT
                a.period,
                a.state,
                a.category,
                v.rfm_segment,
                COUNT(*) AS customers,
                SUM(a.total_orders) AS total_orders,
                SUM(a.total_spent) AS total_spent
            FROM activity_rollups AS a
            JOIN {customer_value} AS v USING (customer_unique_id)
            GROUP BY a.period, a.state, a.category, v.rfm_segment
        """,
        "customer_frequency": f"""
            WITH {customer_rollups_ctes}
            SELECT
                period,
                state,
                category,
                CASE
                    WHEN order_count = 1 THEN '1'
                    WHEN order_count = 2 THEN '2'
                    ELSE '3+'
                END AS bucket,
                COUNT(*) AS customers
            FROM customer_rollups
            GROUP BY period, state, category, bucket
        """,
        "flow": f"""
            WITH order_sellers AS (
                SELECT order_id, seller_id
                FROM {deliveries}
            ),
            base AS (
                SELECT
                    FORMAT_DATE('%Y-%m', DATE(o.purchased_at)) AS month,
                    COALESCE(c.state, 'unknown') AS customer_state,
                    COALESCE(s.state, 'unknown') AS seller_state,
                    p.category_name AS category,
                    o.order_id
                FROM {orders} AS o
                LEFT JOIN {customers} AS c USING (customer_unique_id)
                LEFT JOIN {products} AS p USING (product_id)
                LEFT JOIN order_sellers AS os USING (order_id)
                LEFT JOIN {sellers} AS s ON os.seller_id = s.seller_id
            ),
            purchase_rows AS (
                SELECT
                    b.month,
                    b.customer_state AS filter_state,
                    b.customer_state AS state,
                    IF(GROUPING(b.category) = 1, 'ALL', COALESCE(b.category, 'unknown')) AS category,
                    COUNT(DISTINCT b.order_id) AS order_count,
                    'purchase' AS side
                FROM base AS b
                GROUP BY GROUPING SETS (
                    (b.month, b.customer_state, b.category),
                    (b.month, b.customer_state)
                )
            ),
            sales_rows AS (
                SELECT
                    b.month,
                    IF(GROUPING(b.customer_state) = 1, 'ALL', b.customer_state) AS filter_state,
                    b.seller_state AS state,
                    IF(GROUPING(b.category) = 1, 'ALL', COALESCE(b.category, 'unknown')) AS category,
                    COUNT(DISTINCT b.order_id) AS order_count,
                    'sale' AS side
                FROM base AS b
                GROUP BY GROUPING SETS (
                    (b.month, b.customer_state, b.seller_state, b.category),
                    (b.month, b.customer_state, b.seller_state),
                    (b.month, b.seller_state, b.category),
                    (b.month, b.seller_state)
                )
            )
            SELECT
                month,
                filter_state,
                state,
                category,
                side,
                order_count
            FROM purchase_rows
            UNION ALL
            SELECT month, filter_state, state, category, side, order_count
            FROM sales_rows
        """,
        "sellers": f"""
            WITH {period_orders_cte}
            SELECT
                po.period,
                IF(GROUPING(po.state) = 1, 'ALL', po.state) AS state,
                IF(GROUPING(po.category) = 1, 'ALL', po.category) AS category,
                COUNT(DISTINCT po.seller_id) AS sellers
            FROM period_orders AS po
            WHERE po.order_status NOT IN ('canceled', 'unavailable')
            GROUP BY GROUPING SETS (
                (po.period, po.state, po.category),
                (po.period, po.state),
                (po.period, po.category),
                (po.period)
            )
        """,
        "seller_dimension": f"""
            SELECT
                state,
                city,
                COUNT(DISTINCT seller_id) AS sellers,
                COUNT(*) AS `Record Count`
            FROM {sellers}
            GROUP BY state, city
        """,
        "customers": f"""
            SELECT
                state,
                COUNT(DISTINCT customer_unique_id) AS customers,
                COUNT(*) AS `Record Count`
            FROM {customers}
            GROUP BY state
        """,
        "products": f"""
            SELECT
                category_name AS category,
                COUNT(DISTINCT product_id) AS products,
                AVG(product_weight_g) AS avg_weight_g,
                AVG(product_length_cm) AS avg_length_cm,
                AVG(product_height_cm) AS avg_height_cm,
                AVG(product_width_cm) AS avg_width_cm,
                COUNT(*) AS `Record Count`
            FROM {products}
            GROUP BY category_name
        """,
    }


def build_model_queries(project: str, ml_dataset: str) -> dict[str, str]:
    """Return queries for the aggregated ML outputs, which do not follow the dashboard filters."""
    return {
        name: f"SELECT {', '.join(sorted(columns))} FROM {_table(project, ml_dataset, table)}"
        for name, columns, table in (
            ("customer_segments_ltv", MODEL_COLUMNS["customer_segments_ltv"], "ltv_bazari__segments"),
            ("delay_feature_importance", MODEL_COLUMNS["delay_feature_importance"], "delivery_feature_importance"),
            ("delay_risk_by_region", MODEL_COLUMNS["delay_risk_by_region"], "delivery_risk_by_region"),
        )
    }


def _run_queries(
    client: bigquery.Client,
    queries: dict[str, str],
    allowed_columns: dict[str, set[str]],
    section: str,
) -> dict[str, list[dict[str, Any]]]:
    results: dict[str, list[dict[str, Any]]] = {}
    for name, query in queries.items():
        rows = [dict(row.items()) for row in client.query(query).result()]
        for row in rows:
            unexpected = set(row) - allowed_columns[name]
            if unexpected:
                raise ValueError(f"Colunas não autorizadas em {section}.{name}: {', '.join(sorted(unexpected))}")
        results[name] = rows
    return results


def export_cube(
    client: bigquery.Client,
    project: str,
    dataset: str,
    output: Path,
    ml_dataset: str = DEFAULT_ML_DATASET,
) -> None:
    cube = _run_queries(client, build_queries(project, dataset), CUBE_COLUMNS, "cube")
    models = _run_queries(client, build_model_queries(project, ml_dataset), MODEL_COLUMNS, "models")

    orders = cube["orders"]
    months = sorted({row["month"] for row in orders if row["month"] != "ALL"})
    states = sorted({row["state"] for row in cube["customers"] if row["state"]})
    categories = sorted({row["category"] for row in cube["products"] if row["category"]})
    payload = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "project_id": project,
        "dataset_id": dataset,
        "filters": {
            "states": states,
            "categories": categories,
            "min_month": months[0] if months else None,
            "max_month": months[-1] if months else None,
        },
        "cube": cube,
        "models": models,
    }
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(payload, ensure_ascii=False, separators=(',', ':'), default=_json_default) + "\n", encoding="utf-8")


def _json_default(value: Any) -> Any:
    if isinstance(value, Decimal):
        return int(value) if value == value.to_integral_value() else float(value)
    if hasattr(value, "isoformat"):
        return value.isoformat()
    raise TypeError(f"Tipo não serializável no JSON: {type(value).__name__}")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", default=os.getenv("BQ_PROJECT_ID", DEFAULT_PROJECT))
    parser.add_argument("--dataset", default=os.getenv("BQ_DATASET_ID", DEFAULT_DATASET))
    parser.add_argument("--ml-dataset", default=os.getenv("BQ_ML_DATASET_ID", DEFAULT_ML_DATASET))
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    project = _validate_identifier(args.project, "Projeto BigQuery")
    dataset = _validate_identifier(args.dataset, "Dataset BigQuery")
    ml_dataset = _validate_identifier(args.ml_dataset, "Dataset de ML")
    client = bigquery.Client(project=project)
    export_cube(client, project, dataset, args.output, ml_dataset)
    print(f"Dados agregados exportados para {args.output}")


if __name__ == "__main__":
    main()
