// Kapalı tarayıcı depolaması veya dolu kota oyunu kilitlemesin.
// Başarısız yazılar sadece bu sayfanın ömrü boyunca kullanılabilir.
const temporary = new Map();

export const storage = {
    getItem(key) {
        if (temporary.has(key)) return temporary.get(key);
        try { return localStorage.getItem(key); }
        catch { return null; }
    },
    setItem(key, value) {
        try {
            if (value === null) localStorage.removeItem(key);
            else localStorage.setItem(key, String(value));
            temporary.delete(key);
            return true;
        } catch {
            temporary.set(key, value === null ? null : String(value));
            return false;
        }
    },
    isTemporary(key) {
        return temporary.has(key);
    },
    list(key) {
        try {
            const data = JSON.parse(this.getItem(key));
            return Array.isArray(data) ? data : [];
        } catch { return []; }
    }
};
