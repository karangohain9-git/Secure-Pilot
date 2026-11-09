import ipaddress
import socket
import urllib.parse
from typing import Tuple, List, Optional
from app.core.config import settings

FORBIDDEN_NETWORKS = [
    ipaddress.ip_network("0.0.0.0/8"),          # Current network (only valid as source)
    ipaddress.ip_network("10.0.0.0/8"),         # Private-use (RFC 1918)
    ipaddress.ip_network("100.64.0.0/10"),      # Shared Address Space (CGNAT)
    ipaddress.ip_network("127.0.0.0/8"),        # Loopback
    ipaddress.ip_network("169.254.0.0/16"),     # Link-Local (including cloud metadata 169.254.169.254)
    ipaddress.ip_network("172.16.0.0/12"),      # Private-use (RFC 1918)
    ipaddress.ip_network("192.0.0.0/24"),       # IETF Protocol Assignments
    ipaddress.ip_network("192.0.2.0/24"),       # TEST-NET-1
    ipaddress.ip_network("192.88.99.0/24"),     # 6to4 Relay Anycast
    ipaddress.ip_network("192.168.0.0/16"),     # Private-use (RFC 1918)
    ipaddress.ip_network("198.18.0.0/15"),      # Network Interconnect Device Benchmark
    ipaddress.ip_network("198.51.100.0/24"),    # TEST-NET-2
    ipaddress.ip_network("203.0.113.0/24"),     # TEST-NET-3
    ipaddress.ip_network("224.0.0.0/4"),        # Multicast
    ipaddress.ip_network("240.0.0.0/4"),        # Reserved
    ipaddress.ip_network("255.255.255.255/32"), # Limited Broadcast
    # IPv6
    ipaddress.ip_network("::/128"),             # Unspecified
    ipaddress.ip_network("::1/128"),            # Loopback
    ipaddress.ip_network("fc00::/7"),           # Unique Local (ULA)
    ipaddress.ip_network("fe80::/10"),          # Link-Local Unicast
    ipaddress.ip_network("ff00::/8"),           # Multicast
]

BLOCKED_HOSTNAMES = {
    "localhost",
    "metadata.google.internal",
    "metadata.internal",
    "instance-data",
    "169.254.169.254",
    "100.100.100.200",
}

class SSRFValidationError(Exception):
    pass

def is_ip_allowed(ip_str: str) -> bool:
    try:
        ip = ipaddress.ip_address(ip_str)
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_multicast or ip.is_reserved or ip.is_unspecified:
            return False
        for net in FORBIDDEN_NETWORKS:
            if ip in net:
                return False
        return True
    except ValueError:
        return False

def validate_url(url: str, allowed_ports: Optional[List[int]] = None) -> Tuple[bool, str, str]:
    """
    Validates a target URL against SSRF threats.
    Returns (is_valid, error_or_normalized_url, primary_resolved_ip)
    """
    if allowed_ports is None:
        allowed_ports = settings.SCANNER_ALLOWED_PORTS

    if not url or not isinstance(url, str):
        return False, "Target URL must be a non-empty string.", ""

    url = url.strip()
    if not (url.startswith("http://") or url.startswith("https://")):
        url = "https://" + url

    try:
        parsed = urllib.parse.urlsplit(url)
    except Exception as e:
        return False, f"Invalid URL structure: {str(e)}", ""

    scheme = parsed.scheme.lower()
    if scheme not in ("http", "https"):
        return False, f"Unsupported protocol '{scheme}'. Only HTTP and HTTPS are permitted.", ""

    hostname = parsed.hostname
    if not hostname:
        return False, "No valid hostname found in URL.", ""

    hostname_lower = hostname.lower()

    if hostname_lower in BLOCKED_HOSTNAMES or hostname_lower.endswith(".internal") or hostname_lower.endswith(".local"):
        return False, f"Access to internal or reserved hostname '{hostname}' is strictly prohibited.", ""

    port = parsed.port
    if port is None:
        port = 443 if scheme == "https" else 80

    if port not in allowed_ports:
        return False, f"Port {port} is not allowed. Scanner only targets ports {allowed_ports}.", ""

    # Check if host is direct IP
    try:
        ip_obj = ipaddress.ip_address(hostname_lower)
        if not is_ip_allowed(str(ip_obj)):
            return False, f"Direct access to private, loopback, or metadata IP '{hostname}' is strictly blocked.", ""
        primary_ip = str(ip_obj)
    except ValueError:
        # Resolve hostname and verify every resolved IP
        try:
            addr_info = socket.getaddrinfo(hostname, port, socket.AF_UNSPEC, socket.SOCK_STREAM)
        except socket.gaierror as e:
            return False, f"DNS resolution failed for '{hostname}': {str(e)}", ""
        except Exception as e:
            return False, f"Host resolution error for '{hostname}': {str(e)}", ""

        if not addr_info:
            return False, f"No IP addresses found for hostname '{hostname}'.", ""

        resolved_ips = []
        for res in addr_info:
            sockaddr = res[4]
            ip_addr = sockaddr[0]
            resolved_ips.append(ip_addr)
            if not is_ip_allowed(ip_addr):
                return False, f"Security violation: Hostname '{hostname}' resolves to private/reserved IP {ip_addr}.", ""

        primary_ip = resolved_ips[0]

    # Normalized URL
    normalized_url = urllib.parse.urlunsplit((
        scheme,
        f"{hostname}:{port}" if (scheme == "http" and port != 80) or (scheme == "https" and port != 443) else hostname,
        parsed.path or "/",
        parsed.query,
        ""  # strip fragments
    ))

    return True, normalized_url, primary_ip
