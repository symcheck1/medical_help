function layout(title, body, user = null) {
  const nav = user ? `
    <div class="navbar">
      <a class="brand" href="/">SymCheck</a>
      <nav>
        ${user.role === 'admin'   ? '<a href="/admin">Dashboard</a><a href="/admin/users">Users</a>' : ''}
        ${user.role === 'doctor'  ? '<a href="/doctor">My Patients</a>' : ''}
        ${user.role === 'patient' ? '<a href="/patient">My Dashboard</a>' : ''}
        <a href="/symptom-checker">Symptom Checker</a>
        <a href="/logout">Logout</a>
      </nav>
    </div>` : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | SymCheck</title>
<link rel="stylesheet" href="/css/style.css">
</head>
<body>
${nav}
<div class="container page-wrap">
${body}
</div>
</body></html>`;
}

module.exports = layout;
