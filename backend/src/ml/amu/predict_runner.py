import sys
import json

from predict import predict_amu


def main():
    try:
        input_data = sys.stdin.read()

        if not input_data:
            print(json.dumps({
                "error": "No input data received"
            }))
            return

        data = json.loads(input_data)

        result = predict_amu(data)

        print(json.dumps(result))

    except Exception as e:
        print(json.dumps({
            "error": str(e)
        }))


if __name__ == "__main__":
    main()