const axios = require('axios');
const net = require('net');

const MAX_GEOIP_CACHE_SIZE = 1000;

class GeoIpService {
    constructor() {
        this.cache = new Map();
    }

    isPrivateIp(ip) {
        if (!ip || ip === 'localhost' || ip === '127.0.0.1' || ip === '::1') return true;
        const lower = ip.toLowerCase();
        // IPv6 ULA (fc00::/7) o Link-local (fe80::/10)
        if (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80:')) {
            return true;
        }
        // IPv4 privada: 10.x.x.x, 172.16-31.x.x, 192.168.x.x, 100.64-127.x.x (CGNAT)
        const parts = ip.split('.').map(Number);
        if (parts.length === 4) {
            if (parts[0] === 10 || parts[0] === 127) return true;
            if (parts[0] === 192 && parts[1] === 168) return true;
            if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
            if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
            if (parts[0] === 169 && parts[1] === 254) return true;
        }
        return false;
    }

    setCache(ip, info) {
        if (this.cache.size >= MAX_GEOIP_CACHE_SIZE) {
            const oldestKey = this.cache.keys().next().value;
            this.cache.delete(oldestKey);
        }
        this.cache.set(ip, info);
    }

    getFlagEmoji(countryCode) {
        if (!countryCode || countryCode.length !== 2) return '';
        const codePoints = countryCode
            .toUpperCase()
            .split('')
            .map(char => 127397 + char.charCodeAt(0));
        return String.fromCodePoint(...codePoints);
    }

    async lookup(ip) {
        if (!ip) return null;
        const cleanIp = ip.trim().replace(/^::ffff:/, '');

        if (this.isPrivateIp(cleanIp)) {
            return {
                ip: cleanIp,
                isLocal: true,
                country: 'Red Local',
                countryCode: 'LAN',
                city: 'LAN',
                flag: '🏠',
                isp: 'Local Network'
            };
        }

        if (this.cache.has(cleanIp)) {
            return this.cache.get(cleanIp);
        }

        if (!net.isIP(cleanIp)) {
            return {
                ip: cleanIp,
                isLocal: false,
                country: 'Desconocido',
                countryCode: '',
                city: '',
                flag: '🌐',
                isp: ''
            };
        }

        try {
            const resp = await axios.get(`http://ip-api.com/json/${encodeURIComponent(cleanIp)}?fields=status,country,countryCode,city,isp`, {
                timeout: 3000
            });

            if (resp.data && resp.data.status === 'success') {
                const info = {
                    ip: cleanIp,
                    isLocal: false,
                    country: resp.data.country || '',
                    countryCode: resp.data.countryCode || '',
                    city: resp.data.city || '',
                    flag: this.getFlagEmoji(resp.data.countryCode),
                    isp: resp.data.isp || ''
                };
                this.setCache(cleanIp, info);
                return info;
            }
        } catch (err) {
            // Silencioso ante fallo de red externa
        }

        const fallback = {
            ip: cleanIp,
            isLocal: false,
            country: 'Desconocido',
            countryCode: '',
            city: '',
            flag: '🌐',
            isp: ''
        };
        this.setCache(cleanIp, fallback);
        return fallback;
    }
}

module.exports = new GeoIpService();

