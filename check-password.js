const validator = require('validator');

const password1 = 'admin123';
const password2 = 'Admin1234';

console.log('Password validation check (as per userModels.js):');
console.log('Rules: minLength=8, minLowercase=1, minUppercase=0, minNumbers=1, minSymbols=0');
console.log('');

const options = {
    minLength: 8,
    minLowercase: 1,
    minUppercase: 0,
    minNumbers: 1,
    minSymbols: 0
};

const result1 = validator.isStrongPassword(password1, options);
const result2 = validator.isStrongPassword(password2, options);

console.log(`'${password1}' -> ${result1 ? '✅ VALID' : '❌ INVALID'}`);
console.log(`'${password2}' -> ${result2 ? '✅ VALID' : '❌ INVALID'}`);
