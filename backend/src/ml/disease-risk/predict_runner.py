import json
import sys
from predict import predict_disease


def main():
    try:
        raw = sys.stdin.read()
        if not raw:
            print(json.dumps({"error": "No input data received"}))
            return
        print(json.dumps(predict_disease(json.loads(raw))))
    except Exception as exc:
        print(json.dumps({"error": str(exc)}))

if __name__ == "__main__":
    main()
