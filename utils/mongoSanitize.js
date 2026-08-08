const sanitize = (value) => {
    if (value instanceof Object) {
        for (const key in value) {
            if (key.startsWith('$')) {
                delete value[key];
            } else {
                sanitize(value[key]);
            }
        }
    } else if (Array.isArray(value)) {
        value.forEach((item, index) => {
            if (item instanceof Object) {
                for (const key in item) {
                    if (key.startsWith('$')) {
                        delete item[key];
                    } else {
                        sanitize(item[key]);
                    }
                }
            }
        });
    }
    return value;
};

module.exports = (req, res, next) => {
    if (req.body) sanitize(req.body);
    if (req.params) sanitize(req.params);
    if (req.query) sanitize(req.query);
    next();
};
