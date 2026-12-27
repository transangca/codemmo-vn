<?php
/**
 * CODEMMO.VN — Admin API (PHP / Node / Cloudflare Workers compatible)
 * Bảo mật: PBKDF2-SHA256 password, TOTP 2FA (RFC 6238), HMAC signed session cookie,
 *          rate-limit, nhật ký bảo mật, quản lý phiên.
 * Mặc định: admin / Codemmo@2026  (đổi ngay sau khi đăng nhập)
 */
declare(strict_types=1);
session_start();
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');

const DATA_FILE = __DIR__ . '/admin_data.json';
const ADMIN_USER = 'admin';
const SESSION_TTL = 43200; // 12h
const TICKET_TTL = 300;    // 5 phút

function cfg_defaults(): array {
    return [
        'passwordSalt' => bin2hex(random_bytes(16)),
        'passwordHash' => '',
        'totpSecret' => null,
        'passwordChanged' => false,
        'settings' => [
            'siteName' => 'CODEMMO.VN',
            'heroTitle' => 'THIẾT KẾ WEBSITE MMO',
            'heroText' => 'Tự động hóa quy trình kiếm tiền online của bạn',
            'bannerText' => 'GIỚI THIỆU KHÁCH HÀNG MUA CODE NHẬN NGAY 16% - 20% GIÁ TRỊ CỦA CODE ĐÓ!',
        ],
        'sessions' => [],
        'logs' => [],
        'attempts' => [],
    ];
}
function hash_pwd(string $pwd, string $salt): string {
    return hash_pbkdf2('sha256', $pwd, $salt, 100000, 64, true);
}
function load_cfg(): array {
    $d = cfg_defaults();
    if (file_exists(DATA_FILE)) {
        $j = json_decode((string)file_get_contents(DATA_FILE), true);
        if (is_array($j)) $d = array_merge($d, $j);
    }
    if (!$d['passwordHash']) $d['passwordHash'] = hash_pwd('Codemmo@2026', $d['passwordSalt']);
    return $d;
}
function save_cfg(array $d): void {
    file_put_contents(DATA_FILE, json_encode($d, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX);
}
function respond(array $d, int $code = 200): never {
    http_response_code($code);
    echo json_encode($d, JSON_UNESCAPED_UNICODE);
    exit;
}
function fail(string $msg, int $code = 401): never { respond(['error' => $msg], $code); }
function add_log(array &$d, string $event, bool $ok, string $detail = ''): void {
    $d['logs'][] = ['time' => gmdate('c'), 'event' => $event, 'ok' => $ok, 'detail' => $detail, 'ip' => $_SERVER['REMOTE_ADDR'] ?? 'unknown'];
    $d['logs'] = array_slice($d['logs'], -80);
}
function client_ip(): string { return (string)($_SERVER['REMOTE_ADDR'] ?? 'unknown'); }
function check_rate(array &$d, string $key, int $max = 8, int $window = 300): void {
    $now = time();
    $d['attempts'][$key] = array_values(array_filter($d['attempts'][$key] ?? [], fn($t) => $now - $t < $window));
    if (count($d['attempts'][$key]) >= $max) {
        add_log($d, 'RATE_LIMIT', false, $key);
        save_cfg($d);
        fail('Quá nhiều lần thử. Vui lòng đợi 5 phút.', 429);
    }
    $d['attempts'][$key][] = $now;
}
function b32_encode(string $bytes): string {
    $alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; $bits = ''; $out = '';
    for ($i = 0; $i < strlen($bytes); $i++) $bits .= str_pad(decbin(ord($bytes[$i])), 8, '0', STR_PAD_LEFT);
    foreach (str_split($bits, 5) as $g) $out .= $alpha[bindec(str_pad($g, 5, '0'))];
    return $out;
}
function b32_decode(string $s): string {
    $alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; $bits = ''; $out = '';
    foreach (strtoupper(str_replace('=', '', $s)) as $c) {
        $p = strpos($alpha, $c); if ($p === false) continue;
        $bits .= str_pad(decbin($p), 5, '0', STR_PAD_LEFT);
    }
    foreach (str_split($bits, 8) as $g) if (strlen($g) === 8) $out .= chr(bindec($g));
    return $out;
}
function totp(string $secretB32, int $counter, int $digits = 6): string {
    $msg = pack('N2', 0, $counter);
    $hash = hash_hmac('sha1', $msg, b32_decode($secretB32), true);
    $off = ord(substr($hash, -1)) & 0x0f;
    $num = (unpack('N', substr($hash, $off, 4))[1] & 0x7fffffff) % (10 ** $digits);
    return str_pad((string)$num, $digits, '0', STR_PAD_LEFT);
}
function totp_ok(string $secretB32, string $code, int $skew = 1): bool {
    if (!preg_match('/^\d{6}$/', $code)) return false;
    $c = intdiv(time(), 30);
    for ($i = -$skew; $i <= $skew; $i++) if (hash_equals(totp($secretB32, $c + $i), $code)) return true;
    return false;
}
function sign_token(string $payloadB64, string $secret): string {
    return rtrim(strtr(base64_encode(hash_hmac('sha256', $payloadB64, $secret, true)), '+/', '-_'), '=');
}
function issue_session(string $secret): array {
    $id = bin2hex(random_bytes(16));
    $now = time();
    $payload = rtrim(strtr(base64_encode(json_encode(['sid' => $id, 'sub' => ADMIN_USER, 'iat' => $now, 'exp' => $now + SESSION_TTL])), '+/', '-_'), '=');
    return ['id' => $id, 'token' => $payload . '.' . sign_token($payload, $secret), 'created' => $now, 'expires' => $now + SESSION_TTL];
}
function current_session(array $d): ?array {
    $cookie = $_COOKIE['cm_session'] ?? '';
    if (!str_contains($cookie, '.')) return null;
    [$p, $s] = explode('.', $cookie, 2);
    if (!hash_equals(sign_token($p, $d['passwordSalt']), $s)) return null;
    $data = json_decode(base64_decode(strtr($p, '-_', '+/')), true);
    if (!is_array($data) || ($data['sub'] ?? '') !== ADMIN_USER || ($data['exp'] ?? 0) < time()) return null;
    $sid = (string)($data['sid'] ?? '');
    foreach ($d['sessions'] as $ses) if ($ses['id'] === $sid && $ses['expires'] > time()) return $ses;
    return null;
}
function require_auth(array $d): never {
    if (!current_session($d)) fail('Phiên đăng nhập không hợp lệ hoặc đã hết hạn');
}

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];
$body = json_decode((string)file_get_contents('php://input') ?: '{}', true) ?: [];
$d = load_cfg();
$ip = client_ip();

if ($action === 'health') respond(['ok' => true, 'service' => 'codemmo-admin']);

if ($action === 'session') {
    $ses = current_session($d);
    respond($ses ? ['ok' => true, 'user' => ADMIN_USER, 'session' => $ses['id']] : ['ok' => false]);
}
if ($action === 'data') {
    respond(['admin' => (bool)current_session($d), 'settings' => $d['settings']]);
}
if ($action === 'login' && $method === 'POST') {
    check_rate($d, 'login:' . $ip, 10, 300);
    $u = trim((string)($body['username'] ?? ''));
    $p = (string)($body['password'] ?? '');
    if ($u !== ADMIN_USER || !hash_equals($d['passwordHash'], hash_pwd($p, $d['passwordSalt']))) {
        add_log($d, 'LOGIN_FAIL', false, 'Sai tài khoản/mật khẩu'); save_cfg($d);
        fail('Tài khoản hoặc mật khẩu không đúng');
    }
    if (!empty($d['totpSecret'])) {
        $ticket = bin2hex(random_bytes(20));
        $_SESSION['cm_ticket'] = ['ticket' => $ticket, 'exp' => time() + TICKET_TTL];
        add_log($d, 'STEP1_OK', true, 'Chờ mã 2FA'); save_cfg($d);
        respond(['ok' => true, 'require2fa' => true, 'ticket' => $ticket]);
    }
    $ses = issue_session($d['passwordSalt']);
    $d['sessions'] = array_values(array_filter($d['sessions'], fn($x) => $x['expires'] > time()));
    $d['sessions'][] = ['id' => $ses['id'], 'ip' => $ip, 'created' => $ses['created'], 'expires' => $ses['expires']];
    add_log($d, 'LOGIN_OK', true, 'Đăng nhập (chưa bật 2FA)'); save_cfg($d);
    setcookie('cm_session', $ses['token'], ['expires' => $ses['expires'], 'path' => '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => !empty($_SERVER['HTTPS'])]);
    respond(['ok' => true, 'user' => ADMIN_USER]);
}
if ($action === 'verify2fa' && $method === 'POST') {
    check_rate($d, '2fa:' . $ip, 8, 300);
    $t = $_SESSION['cm_ticket'] ?? null;
    if (!is_array($t) || $t['exp'] < time() || !hash_equals((string)$t['ticket'], (string)($body['ticket'] ?? ''))) fail('Phiên xác thực 2FA đã hết hạn');
    unset($_SESSION['cm_ticket']);
    if (!totp_ok((string)$d['totpSecret'], (string)($body['code'] ?? ''))) {
        add_log($d, '2FA_FAIL', false, 'Mã xác thực sai'); save_cfg($d);
        fail('Mã 2FA không đúng hoặc đã hết hạn');
    }
    $ses = issue_session($d['passwordSalt']);
    $d['sessions'] = array_values(array_filter($d['sessions'], fn($x) => $x['expires'] > time()));
    $d['sessions'][] = ['id' => $ses['id'], 'ip' => $ip, 'created' => $ses['created'], 'expires' => $ses['expires']];
    add_log($d, 'LOGIN_OK', true, 'Đăng nhập qua 2FA'); save_cfg($d);
    setcookie('cm_session', $ses['token'], ['expires' => $ses['expires'], 'path' => '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => !empty($_SERVER['HTTPS'])]);
    respond(['ok' => true, 'user' => ADMIN_USER]);
}
if ($action === 'logout' && $method === 'POST') {
    $ses = current_session($d);
    if ($ses) {
        $d['sessions'] = array_values(array_filter($d['sessions'], fn($x) => $x['id'] !== $ses['id']));
        add_log($d, 'LOGOUT', true, ''); save_cfg($d);
    }
    setcookie('cm_session', '', ['expires' => time() - 3600, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax']);
    respond(['ok' => true]);
}

require_auth($d);
$ses = current_session($d);

if ($action === 'security') {
    respond(['security' => ['totpEnabled' => !empty($d['totpSecret']), 'passwordChanged' => !empty($d['passwordChanged'])]]);
}
if ($action === 'sessions') {
    $now = time();
    respond(['sessions' => array_map(fn($x) => [
        'id' => $x['id'], 'ip' => $x['ip'], 'created' => gmdate('c', $x['created']),
        'expires' => gmdate('c', $x['expires']), 'current' => $x['id'] === $ses['id'],
    ], $d['sessions'])]);
}
if ($action === 'sessions/revoke' && $method === 'POST') {
    $id = (string)($body['id'] ?? '');
    $d['sessions'] = array_values(array_filter($d['sessions'], fn($x) => $x['id'] !== $id || $x['id'] === $ses['id']));
    add_log($d, 'SESSION_REVOKE', true, $id); save_cfg($d);
    respond(['ok' => true]);
}
if ($action === 'logs') { respond(['logs' => $d['logs']]); }
if ($action === 'section' && $method === 'POST') {
    if (!is_array($body['data'] ?? null)) fail('Dữ liệu không hợp lệ', 400);
    $allowed = ['siteName', 'heroTitle', 'heroText', 'bannerText'];
    foreach ($body['data'] as $k => $v) if (in_array($k, $allowed, true)) $d['settings'][$k] = trim((string)$v);
    add_log($d, 'SETTINGS_SAVE', true, implode(',', array_keys($body['data']))); save_cfg($d);
    respond(['ok' => true, 'data' => $d['settings']]);
}
if ($action === 'password' && $method === 'POST') {
    $new = (string)($body['newPassword'] ?? '');
    if (strlen($new) < 8) fail('Mật khẩu mới phải có ít nhất 8 ký tự', 400);
    if (!hash_equals($d['passwordHash'], hash_pwd((string)($body['currentPassword'] ?? ''), $d['passwordSalt']))) fail('Mật khẩu hiện tại không đúng', 400);
    $d['passwordSalt'] = bin2hex(random_bytes(16));
    $d['passwordHash'] = hash_pwd($new, $d['passwordSalt']);
    $d['passwordChanged'] = true;
    $d['sessions'] = array_values(array_filter($d['sessions'], fn($x) => $x['id'] === $ses['id']));
    add_log($d, 'PASSWORD_CHANGE', true, 'Các phiên khác đã bị đăng xuất'); save_cfg($d);
    respond(['ok' => true]);
}
if ($action === '2fa/setup' && $method === 'POST') {
    if (!empty($d['totpSecret'])) fail('2FA đã được bật');
    $secret = b32_encode(random_bytes(20));
    $_SESSION['cm_2fa_secret'] = $secret;
    $label = rawurlencode('CODEMMO.VN:' . ADMIN_USER);
    respond(['secret' => $secret, 'otpauth' => "otpauth://totp/$label?secret=$secret&issuer=CODEMMO.VN&algorithm=SHA1&digits=6&period=30"]);
}
if ($action === '2fa/enable' && $method === 'POST') {
    $secret = (string)($_SESSION['cm_2fa_secret'] ?? '');
    if ($secret === '' || $secret !== (string)($body['secret'] ?? '')) fail('Khóa 2FA không hợp lệ, hãy bật lại');
    if (!totp_ok($secret, (string)($body['code'] ?? ''))) fail('Mã xác thực không đúng', 400);
    $d['totpSecret'] = $secret;
    unset($_SESSION['cm_2fa_secret']);
    add_log($d, '2FA_ENABLE', true, ''); save_cfg($d);
    respond(['ok' => true]);
}
if ($action === '2fa/disable' && $method === 'POST') {
    if (empty($d['totpSecret']) || !totp_ok($d['totpSecret'], (string)($body['code'] ?? ''))) fail('Mã xác thực không đúng', 400);
    $d['totpSecret'] = null;
    add_log($d, '2FA_DISABLE', true, ''); save_cfg($d);
    respond(['ok' => true]);
}
fail('Không tìm thấy endpoint', 404);
