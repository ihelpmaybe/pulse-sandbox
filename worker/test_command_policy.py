import unittest
from unittest.mock import Mock

from pulse_worker.serve_health import Handler


class CommandPolicyTest(unittest.TestCase):
    def test_worker_advertises_only_read_commands(self):
        request = Mock(path="/commands")
        Handler.do_GET(request)
        status, body = request._send_json.call_args.args
        self.assertEqual(status, 200)
        self.assertEqual(body["policy"], {"signing": "human-only", "canBroadcast": False})
        self.assertEqual({tool["id"] for tool in body["commands"]}, {"health", "list_tables"})

    def test_worker_rejects_broadcast_route(self):
        request = Mock(path="/sendTx")
        Handler.do_GET(request)
        self.assertEqual(request._send_json.call_args.args[0], 404)
        self.assertFalse(hasattr(Handler, "do_POST"))
