"""worker-table-v1 envelope + OpenBB bridge/dex research table."""
import unittest

from pulse_worker.openbb_bridge_dex import OPENBB_PROVIDER_ID, bridge_dex_quotes_table
from pulse_worker.serve_health import read_table, TABLE_IDS
from pulse_worker.table_contract import WORKER_TABLE_SCHEMA_ID, WorkerTableContractError, worker_table_envelope


class WorkerTableSchemaTest(unittest.TestCase):
    def test_all_table_ids_serve_envelope(self):
        for table_id in TABLE_IDS:
            payload = read_table(table_id)
            self.assertEqual(payload["schemaId"], WORKER_TABLE_SCHEMA_ID)
            self.assertEqual(payload["id"], table_id)
            self.assertIsInstance(payload["rows"], list)

    def test_bridge_dex_quotes_openbb_provider(self):
        raw = bridge_dex_quotes_table()
        self.assertEqual(raw["id"], "bridge-dex-quotes")
        self.assertIn(OPENBB_PROVIDER_ID, raw["provenance"]["sources"])
        env = worker_table_envelope(raw)
        self.assertEqual(env["schemaId"], WORKER_TABLE_SCHEMA_ID)

    def test_invalid_table_raises(self):
        with self.assertRaises(WorkerTableContractError):
            worker_table_envelope({"id": "x"})


if __name__ == "__main__":
    unittest.main()