const sanitizeHtml = (str) => {
    if (typeof str !== 'string') return str;
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
        .replace(/\//g, '&#x2F;')
        .replace(/`/g, '&#x60;');
};

const sanitize = (value) => {
    if (typeof value === 'string') {
        return sanitizeHtml(value);
    }
    if (Array.isArray(value)) {
        return value.map(item => sanitize(item));
    }
    if (value instanceof Object) {
        for (const key in value) {
            value[key] = sanitize(value[key]);
        }
    }
    return value;
};

module.exports = (req, res, next) => {
    if (req.body) sanitize(req.body);
    if (req.params) sanitize(req.params);
    if (req.query) sanitize(req.query);
    next();
};
