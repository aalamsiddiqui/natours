const nodemailer = require('nodemailer');

class Email {
    constructor(user, url) {
        this.to = user.email;
        this.firstName = user.name.split(' ')[0];
        this.url = url;
        this.from = `Aalam Siddiqui <${process.env.EMAIL_FROM}>`;
    }

    newTransport() {
        return nodemailer.createTransport({
            host: process.env.EMAIL_HOST,
            port: process.env.EMAIL_PORT,
            auth: {
                user: process.env.EMAIL_USERNAME,
                pass: process.env.EMAIL_PASSWORD
            }
        });
    }

    async send(template, subject) {
        // For now, send a simple text email. Later you can add HTML templates!
        const mailOptions = {
            from: this.from,
            to: this.to,
            subject,
            text: `Hello ${this.firstName},\n\nForgot your password? Submit a PATCH request with your new password and passwordConfirm to: ${this.url}.\n\nIf you didn't forget your password, please ignore this email!`
        };

        await this.newTransport().sendMail(mailOptions);
    }

    async sendPasswordReset() {
        await this.send('passwordReset', 'Your password reset token (valid for 10 minutes)');
    }
}

module.exports = Email;
