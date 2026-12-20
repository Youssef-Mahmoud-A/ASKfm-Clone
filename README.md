# ASKfm Clone: Backend API

A personal project I built to learn backend development. It is a REST API inspired by ASKfm, made with **Node.js, Express, MongoDB and Redis**, where users can sign up and receive questions, including anonymous ones.

There is no frontend, and it is not meant to be used as a production service.

## Features

**Authentication and accounts**

- Email/password registration and login
- Email confirmation with one-time passwords (OTPs)
- Google sign-in through Google ID token verification
- Forgot-password and password-reset flow
- JWT access and refresh tokens, with refresh-token rotation and revocation
- Logout from the current device or from all sessions

**Questions and messages**

- Send a message to any registered user, signed in or anonymously
- Attach up to three images per message
- List received, sent or all messages with pagination
- Read or delete a received message

**Infrastructure and security**

- MongoDB persistence through Mongoose
- Redis for OTPs, token revocation and rate limiting
- Request validation with Zod
- Password hashing with bcrypt, and phone numbers encrypted with AES-256-CBC
- Role-based authorization
- Helmet security headers and Morgan request logging
- Upload checks based on file contents, not only the file extension

## Tech stack

| Area | Technology |
| --- | --- |
| Runtime | Node.js `26.13.0` |
| Web framework | Express 5 |
| Database | MongoDB, Mongoose |
| Cache and temporary state | Redis |
| Authentication | JSON Web Tokens, `google-auth-library`, bcrypt |
| Validation | Zod |
| File uploads | Multer, `file-type` |
| Email | Nodemailer (Gmail) |
| Security and middleware | Helmet, CORS, `express-rate-limit`, `geoip-lite`, Morgan |

## Getting started

### Prerequisites

- Node.js `26.13.0`
- MongoDB and Redis, both running before the API starts
- A Gmail account with an [app password](https://support.google.com/accounts/answer/185833), used to send OTP emails
- A Google OAuth Web Client ID, if you want to use Google sign-in

### Installation

```bash
git clone https://github.com/Youssef-Mahmoud-A/ASKfm-Clone.git
cd ASKfm-Clone
npm install
```

### Environment variables

The app loads `.env.development` or `.env.production` from the project root, depending on `NODE_ENV`.

```env
PORT=9000

DB_URI=mongodb://127.0.0.1:27017/askfm
REDIS_URI=redis://127.0.0.1:6379

APPLICATION_NAME=ASKfm Clone
APP_EMAIL=your-email@gmail.com
APP_PASSWORD=your-gmail-app-password

SALT=12
IV_LENGTH=16
ENC_KEY=replace-with-exactly-32-characters

ACCESS_USER_TOKEN_SIGNATURE=replace-with-a-secure-secret
REFRESH_USER_TOKEN_SIGNATURE=replace-with-a-secure-secret
ACCESS_ADMIN_TOKEN_SIGNATURE=replace-with-a-secure-secret
REFRESH_ADMIN_TOKEN_SIGNATURE=replace-with-a-secure-secret
ACCESS_TOKEN_EXPIRES_IN=1800
REFRESH_TOKEN_EXPIRES_IN=31536000

WEB_CLIENT_IDS=your-google-web-client-id
ORIGINS=http://localhost:3000

TWITTER=
FACEBOOK=
INSTAGRAM=
```

| Variable | Notes |
| --- | --- |
| `ENC_KEY` | Must be exactly 32 characters, otherwise signup fails with `Invalid key length` |
| `*_TOKEN_SIGNATURE` | Use a different secret for each of the four |
| `*_EXPIRES_IN` | Token lifetimes in seconds |
| `WEB_CLIENT_IDS`, `ORIGINS` | Both must be set or the app will not start. Separate multiple values with commas |
| `TWITTER`, `FACEBOOK`, `INSTAGRAM` | Links shown in the email template |

Generate a valid `ENC_KEY` with:

```bash
node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"
```

Never commit environment files or real credentials.

### Run the API

Development, restarting when files in `src/` change:

```bash
npm run start:dev
```

There is also a `start:prod` script that runs the API in cluster mode. It needs [PM2](https://pm2.keymetrics.io/) installed globally (`npm install -g pm2`).

The API listens on `http://localhost:9000` unless `PORT` is set.

> **Getting `429 Too Many Requests` on every request?** The rate limiter only accepts requests from IP addresses located in Egypt, and `localhost` has no location. For local development, change the `limit` function in `src/common/utils/limiter.js` to return `limit` for every request.

## API overview

This is a summary of the endpoints. The [Postman collection](#postman-collection) has the full details: request fields, validation rules and example responses.

### Authentication header

Send the access token on its own in the `Authorization` header, **without** a `Bearer` prefix:

```http
Authorization: <access-token>
```

`POST /user/rotate-token` expects the refresh token in the same header.

### Authentication: `/auth`

| Method | Endpoint | Description | Body |
| --- | --- | --- | --- |
| `POST` | `/auth/signup` | Register and receive a confirmation OTP | `username`, `email`, `phone`, `password`, `confirmPassword` |
| `PATCH` | `/auth/confirm-email` | Confirm the email address | `email`, `otp` |
| `PATCH` | `/auth/resend-confirm-email` | Request another confirmation OTP | `email` |
| `POST` | `/auth/login` | Log in and receive tokens | `email`, `password` |
| `POST` | `/auth/signup-with-gmail` | Sign up or log in with Google | `idToken` |
| `POST` | `/auth/forgot-password-request` | Request a password-reset OTP | `email` |
| `POST` | `/auth/confirm-forgot-password` | Check a password-reset OTP | `email`, `otp` |
| `PATCH` | `/auth/reset-password` | Set a new password | `email`, `otp`, `password`, `confirmPassword` |

### Users: `/user`

| Method | Endpoint | Description | Access |
| --- | --- | --- | --- |
| `GET` | `/user/` | Get the current user's profile | Access token |
| `PATCH` | `/user/profile-image` | Upload an image in the `attachment` form field | Access token |
| `PATCH` | `/user/` | Update the signed-in admin's own account | Admin access token |
| `POST` | `/user/rotate-token` | Get a new pair of tokens | Refresh token |
| `POST` | `/user/logout` | Log out. JSON body: `{"action": 0}` for this device, `{"action": 1}` for all sessions | Access token |

### Messages: `/message`

| Method | Endpoint | Description | Access |
| --- | --- | --- | --- |
| `POST` | `/message/` | Send a message | Public, access token optional |
| `GET` | `/message/` | List messages, newest first | Access token |
| `GET` | `/message/:messageId` | Get a received message | Recipient |
| `DELETE` | `/message/:messageId` | Delete a received message | Recipient |

To send a message anonymously, leave out the `Authorization` header.

## Postman collection

[`postman/ASKfm-Clone.postman_collection.json`](postman/ASKfm-Clone.postman_collection.json) documents every endpoint, with example requests and responses.

1. In Postman, choose **Import** and select the file.
2. Open the collection's **Variables** tab and set `baseUrl`, plus an `email` you can receive mail at.
3. Run **Sign up**, put the code from the email in the `otp` variable, then run **Confirm email** and **Log in**.

Logging in saves the access and refresh tokens, so the other requests are authorized automatically.

## Project structure

```text
postman/                 # Postman collection
src/
├── DB/                  # MongoDB and Redis connections, Mongoose models
├── common/              # Shared utilities, services, security, validation
├── middleware/          # Authentication, validation, uploads, error handling
├── modules/
│   ├── authentication/  # Registration, login, email and password flows
│   ├── message/         # Message endpoints and business logic
│   └── user/            # Profile and account endpoints
├── config.js            # Environment configuration
└── main.js              # Express application setup
```

## Current limitations

Things I have not built or finished yet:

- Messages can be sent, read, listed and deleted, but not answered or edited.
- Uploading a profile image stores the file and returns its path, but does not link it to the user's profile yet.
- The `ORIGINS` list is read but not enforced yet.
- Uploaded images are stored on the local disk.
- There are no automated tests yet.

## Author

**Youssef Mahmoud** ([GitHub](https://github.com/Youssef-Mahmoud-A))
