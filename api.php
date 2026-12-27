<?php
/**
 * DICHVU.INFO — Admin auth + lưu nội dung (PHP)
 * Mặc định: admin / Dichvu@2026
 */
session_start();
header('Content-Type: application/json; charset=utf-8');

const DATA_FILE = __DIR__ . '/admin_data.json';
const ADMIN_USER = 'admin';

function defaults() {
    return [
        'passwordHash' => password_hash('Dichvu@2026', PASSWORD_DEFAULT),
        'settings' => [
            'heroTitle' => 'THIẾT KẾ WEBSITE MMO',
            'heroText' => 'Tự động hóa quy trình kiếm tiền online của bạn',
            'bannerText' => 'GIỚI THIỆU KHÁCH HÀNG MUA CODE NHẬN NGAY 16% - 20% GIÁ TRỊ CỦA CODE ĐÓ!',
        ],
    ];
}
function load_data() {
    if (!file_exists(DATA_FILE)) return defaults();
    $d = json_decode(file_get_contents(DATA_FILE), true);
    return is_array($d) ? array_merge(defaults(), $d) : defaults();
}
function save_data($d) {
    file_put_contents(DATA_FILE, json_encode($d, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX);
}
function fail($msg, $code = 401) {
    http_response_code($code);
    echo json_encode(['error' => $msg], JSON_UNESCAPED_UNICODE);
    exit;
}

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];
$body = json_decode(file_get_contents('php://input') ?: '{}', true) ?: [];
$data = load_data();

if ($action === 'health') { echo json_encode(['ok' => true]); exit; }
if ($action === 'data') {
    echo json_encode(['admin' => !empty($_SESSION['dv_admin']), 'settings' => $data['settings']], JSON_UNESCAPED_UNICODE);
    exit;
}
if ($action === 'login' && $method === 'POST') {
    if (trim((string)($body['username'] ?? '')) !== ADMIN_USER || !password_verify((string)($body['password'] ?? ''), $data['passwordHash'])) {
        fail('Tài khoản hoặc mật khẩu không đúng');
    }
    session_regenerate_id(true);
    $_SESSION['dv_admin'] = true;
    echo json_encode(['ok' => true, 'user' => ADMIN_USER]);
    exit;
}
if ($action === 'logout' && $method === 'POST') {
    $_SESSION['dv_admin'] = false;
    echo json_encode(['ok' => true]);
    exit;
}
if (empty($_SESSION['dv_admin'])) fail('Chưa đăng nhập quản trị');

if ($action === 'session') { echo json_encode(['ok' => true, 'user' => ADMIN_USER]); exit; }
if ($action === 'section' && $method === 'POST') {
    if (!is_array($body['data'] ?? null)) fail('Dữ liệu không hợp lệ', 400);
    $data['settings'] = array_merge($data['settings'], $body['data']);
    save_data($data);
    echo json_encode(['ok' => true, 'data' => $data['settings']], JSON_UNESCAPED_UNICODE);
    exit;
}
fail('Không tìm thấy endpoint', 404);
