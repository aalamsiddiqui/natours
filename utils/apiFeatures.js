class APIFeatures {
    constructor(query, queryString) {
        this.query = query
        this.queryString = queryString
    }

    filter() {
        // BUILD THE QUERY
        // 1) FILTERING
        const queryObj = Object.assign({}, this.queryString)
        const excludedFields = ['page', 'sort', 'limit', 'fields']
        excludedFields.forEach(el => delete queryObj[el])

        // ADVANCE FILTERING
        // Convert comparison operators (gte|gt|lte|lt) into their MongoDB form
        let queryStr = JSON.stringify(queryObj)
        queryStr = queryStr.replace(/\b(gte|gt|lte|lt)\b/g, match => `$${match}`)

        // Handle direct equality (e.g. ?duration=7)
        // and advanced operators (e.g. ?duration[gte]=7&duration[lte]=10).
        // Mongoose casts the string values to the schema types automatically,
        // so no manual coercion is needed here.
        const q = JSON.parse(queryStr)

        this.query = this.query.find(q)
        return this;
    }

    sort() {
        if (this.queryString.sort) {
            const sortBy = Array.isArray(this.queryString.sort)
                ? this.queryString.sort.join(',').split(',').join(' ')
                : this.queryString.sort.split(',').join(' ');
            this.query = this.query.sort(sortBy);
        } else {
            this.query = this.query.sort('-createdAt');
        }
        return this;
    }

    limitFields() {
        // 3) Field Limiting
        if (this.queryString.fields) {
            const fields = this.queryString.fields.split(',').join(' ')
            this.query = this.query.select(fields)
        } else {
            this.query = this.query.select('-__v')
        }
        return this;
    }

    paginate() {
        // 4) PAGINATION
        const queryObj = Object.assign({}, this.queryString)
        const page = this.queryString.page * 1 || 1;
        const limit = this.queryString.limit * 1 || 100;
        const skip = (page - 1) * limit

        console.log('PAGE:', page, 'LIMIT:', limit, 'SKIP:', skip)

        this.query = this.query.skip(skip).limit(limit)

        return this;
    }
}

module.exports = APIFeatures

// Code for the APIFeatures class is complete and ready to be used in your application.
//  It provides methods for filtering, sorting, limiting fields, and paginating query results based on the request query parameters.