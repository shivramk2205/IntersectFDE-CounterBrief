"""Zero-dependency launcher. Training is a separate development operation."""

import sys

if sys.version_info < (3, 11):
    sys.exit("CounterBrief needs Python 3.11 or later.")
try:
    from app import main

    main()
except KeyboardInterrupt:
    pass
except Exception as exc:
    sys.exit(
        f"CounterBrief could not start: {exc}. Check port 8000, data/model files and storage permissions."
    )
