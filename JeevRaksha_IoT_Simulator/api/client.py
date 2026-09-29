import requests


def send_telemetry(payload, base_url, access_token):
    """
    Send one telemetry reading from the IoT simulator
    to the authenticated JeevRaksha telemetry endpoint.
    """

    url = f"{base_url.rstrip('/')}/telemetry/ingest"

    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json",
    }

    response = requests.post(
        url,
        json=payload,
        headers=headers,
        timeout=15,
    )

    try:
        data = response.json()
    except ValueError:
        data = {
            "success": False,
            "message": response.text,
        }

    if not response.ok:
        raise RuntimeError(
            f"Telemetry API failed ({response.status_code}): {data}"
        )

    return data