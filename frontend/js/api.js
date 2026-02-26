// Added cache-busting capabilities automatically via API call definition in index.html, keeping standard fetch behaviors.
const API_BASE = 'http://localhost:8080/api';

class ApiService {
    static getToken() {
        return localStorage.getItem('token');
    }

    static setToken(token) {
        localStorage.setItem('token', token);
    }

    static clearToken() {
        localStorage.removeItem('token');
    }

    static async request(endpoint, options = {}) {
        const url = `${API_BASE}${endpoint}`;
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        const token = this.getToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const config = {
            ...options,
            headers
        };

        try {
            const response = await fetch(url, config);
            let data;
            const contentType = response.headers.get("content-type");
            if (contentType && contentType.indexOf("application/json") !== -1) {
                data = await response.json();
            } else {
                data = await response.text();
            }

            if (!response.ok) {
                // Return exact message from backend
                throw new Error(data.message || data || 'System Error Ocurred');
            }

            return data;
        } catch (error) {
            console.error("Fetch Exception: ", error);
            throw error;
        }
    }

    static async login(username, password) {
        return this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ username, password })
        });
    }

    static async getSeats(batchNumber, date) {
        return this.request(`/seats/batch/${batchNumber}?date=${date}`);
    }

    static async bookSeat(seatId, date) {
        return this.request('/seats/book', {
            method: 'POST',
            body: JSON.stringify({ seatId, date })
        });
    }

    static async getRecentActivity() {
        return this.request('/seats/recent');
    }
}
