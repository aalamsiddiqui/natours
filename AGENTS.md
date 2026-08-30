# AGENTS.md

## Project
This repo is a Node.js/Express API for the Natours app. It uses CommonJS, MongoDB with Mongoose, Pug views, and a `public/js` frontend bundle.

## Quick start
- Start app: `npm start`
- Dev mode: `npm run dev`
- Build frontend bundle: `npm run "build :js"`

## Architecture
- `app.js`: Express app setup, middleware, routes, error handling
- `server.js`: DB connection and server startup
- `routes/`: REST resources and view routes
- `controllers/`: request handlers; prefer controller factories for CRUD
- `models/`: Mongoose schemas/models
- `utils/`: helpers such as `catchAsync`, `AppError`, sanitizers, email helpers
- `views/` and `public/`: Pug templates and client assets

## Conventions
- Keep feature logic in controllers; models should define schema and validation
- Follow existing routing patterns: resource paths under `/api/v1/...`
- Reuse the factory pattern in `controllers/handlerFactory.js` for standard CRUD flows
- Use `catchAsync` and `AppError` instead of ad hoc try/catch error handling
- Preserve the current Express setup, especially security middleware and query sanitization
- For browser logic, prefer edits in `public/js/` and the template/view layer rather than introducing a new framework

## Working tips
- Prefer small, targeted edits that match the surrounding style
- Before changing API behavior, inspect the matching route and controller together
- Do not add unnecessary dependencies or rewrite the project structure
- Check the scripts in [package.json](package.json) before running build or watch commands
