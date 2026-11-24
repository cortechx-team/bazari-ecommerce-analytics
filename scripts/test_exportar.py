import json
import tempfile
import unittest
from decimal import Decimal
from pathlib import Path

from scripts.exportar import (
    _validate_identifier,
    build_model_queries,
    build_queries,
    export_cube,
)


class FakeRow(dict):
    def items(self):
        return super().items()


class FakeJob:
    def __init__(self, rows):
        self._rows = rows

    def result(self):
        return self._rows


class FakeBigQueryClient:
    def __init__(self):
        self.queries = []

    def query(self, query):
        self.queries.append(query)
        if "item_price_amount) AS item_price_amount" in query:
            return FakeJob([
                FakeRow({
                    "month": "2018-01",
                    "state": "ALL",
                    "category": "ALL",
                    "order_status": "delivered",
                    "payment_type": "credit_card",
                    "payment_installments": 1,
                    "order_count": 1,
                    "customer_count": 1,
                    "item_price_amount": Decimal("12.34"),
                    "freight_value_amount": Decimal("1.00"),
                    "Record Count": 1,
                })
            ])
        if "COUNT(DISTINCT customer_unique_id) AS customers" in query:
            return FakeJob([FakeRow({"state": "SP", "customers": 1, "Record Count": 1})])
        if "AVG(product_weight_g)" in query:
            return FakeJob([FakeRow({"category": "books", "products": 1})])
        return FakeJob([])


class LeakyBigQueryClient(FakeBigQueryClient):
    def query(self, query):
        if not self.queries:
            self.queries.append(query)
            return FakeJob([FakeRow({"customer_unique_id": "must-not-export"})])
        return super().query(query)


class ExportarTests(unittest.TestCase):
    def test_build_queries_targets_all_seven_marts_and_uses_rollups(self):
        queries = build_queries("bazari-analytics", "marts")

        self.assertEqual(
            set(queries),
            {
                "orders",
                "deliveries",
                "seller_delay_rates",
                "customer_repurchase",
                "customer_value",
                "customer_frequency",
                "flow",
                "sellers",
                "seller_dimension",
                "customers",
                "products",
            },
        )
        self.assertIn("GROUPING SETS", queries["orders"])
        self.assertIn("fct_bazari__deliveries", queries["deliveries"])
        self.assertNotIn("customer_latitude", "".join(queries.values()))
        self.assertNotIn("customer_longitude", "".join(queries.values()))
        self.assertNotIn("seller_id", queries["deliveries"])
        self.assertTrue(all("{" not in query and "}" not in query for query in queries.values()))

    def test_build_model_queries_reads_only_the_ml_dataset(self):
        queries = build_model_queries("bazari-analytics", "ml")

        self.assertEqual(
            set(queries),
            {"customer_segments_ltv", "delay_feature_importance", "delay_risk_by_region"},
        )
        self.assertTrue(all("`bazari-analytics.ml." in query for query in queries.values()))
        self.assertNotIn("SELECT *", "".join(queries.values()))

    def test_export_serializes_an_aggregate_snapshot(self):
        client = FakeBigQueryClient()
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "dashboard.json"
            export_cube(client, "bazari-analytics", "marts", output)
            snapshot = json.loads(output.read_text(encoding="utf-8"))

        self.assertEqual(len(client.queries), 14)
        self.assertEqual(snapshot["project_id"], "bazari-analytics")
        self.assertEqual(snapshot["filters"]["states"], ["SP"])
        self.assertEqual(snapshot["filters"]["categories"], ["books"])
        self.assertEqual(snapshot["cube"]["orders"][0]["item_price_amount"], 12.34)
        self.assertNotIn("customer_unique_id", snapshot)
        self.assertEqual(
            set(snapshot["models"]),
            {"customer_segments_ltv", "delay_feature_importance", "delay_risk_by_region"},
        )

    def test_export_rejects_unapproved_customer_identifiers(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "dashboard.json"
            with self.assertRaisesRegex(ValueError, "Colunas não autorizadas"):
                export_cube(LeakyBigQueryClient(), "bazari-analytics", "marts", output)

    def test_identifiers_are_validated_before_query_construction(self):
        self.assertEqual(_validate_identifier("bazari-analytics", "Projeto"), "bazari-analytics")
        with self.assertRaises(ValueError):
            _validate_identifier("project.dataset", "Projeto")


if __name__ == "__main__":
    unittest.main()
