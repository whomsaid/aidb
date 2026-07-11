# models/

This project uses `mysql2` with raw, parameterized SQL (see `repositories/`) rather than an ORM,
per the project requirements. This folder is reserved for lightweight row-shape documentation /
JSDoc typedefs if you want type hints in editors, e.g.:

```js
/**
 * @typedef {Object} Note
 * @property {number} id
 * @property {number} user_id
 * @property {string} title
 * @property {string} content
 * @property {boolean} is_pinned
 * @property {boolean} is_archived
 * @property {string} created_at
 * @property {string} updated_at
 */
```

If you later migrate to TypeScript, this is where `Note`, `Task`, `User`, `AiJob` interfaces would live.
