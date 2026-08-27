"""
Pytest configuration and environment setup for ReckonBot AI Engine tests.
"""

import sys
import os

# Insert ai-service root into python path for all tests
ai_service_root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if ai_service_root not in sys.path:
    sys.path.insert(0, ai_service_root)
