import pytest
from app.services.ssrf_validator import validate_url, is_ip_allowed

def test_private_ips_blocked():
    private_test_urls = [
        "http://127.0.0.1",
        "http://127.0.0.1:8080",
        "http://localhost",
        "http://10.0.0.1",
        "http://192.168.1.100",
        "http://172.16.5.10",
        "http://0.0.0.0",
        "https://127.0.0.2",
    ]
    for url in private_test_urls:
        is_safe, error, _ = validate_url(url)
        assert not is_safe, f"Expected {url} to be blocked by SSRF validator, but passed!"

def test_cloud_metadata_blocked():
    metadata_urls = [
        "http://169.254.169.254",
        "http://169.254.169.254/latest/meta-data/",
        "http://metadata.google.internal",
        "http://100.100.100.200",
    ]
    for url in metadata_urls:
        is_safe, error, _ = validate_url(url)
        assert not is_safe, f"Expected cloud metadata {url} to be blocked!"

def test_unsupported_protocols_blocked():
    bad_schemes = [
        "file:///etc/passwd",
        "gopher://127.0.0.1:70",
        "ftp://example.com/file.txt",
        "ssh://user@server.com",
    ]
    for url in bad_schemes:
        is_safe, error, _ = validate_url(url)
        assert not is_safe, f"Expected {url} to be rejected due to unsupported scheme!"

def test_port_restriction():
    is_safe, error, _ = validate_url("http://example.com:22")
    assert not is_safe
    assert "Port 22 is not allowed" in error

def test_ip_allowed_function():
    assert not is_ip_allowed("127.0.0.1")
    assert not is_ip_allowed("10.1.2.3")
    assert not is_ip_allowed("192.168.0.1")
    assert not is_ip_allowed("169.254.169.254")
    assert is_ip_allowed("8.8.8.8")
    assert is_ip_allowed("1.1.1.1")
