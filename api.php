<?php
/**
 * CODEMMO.VN — PHP fallback entrypoint (for XAMPP / local PHP hosting).
 * On Cloudflare Workers all /api.php requests are handled by worker.js + KV.
 * Local PHP mode uses JSON file storage in ./data/ with the same API contract.
 */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
$ACTION = $_GET['action'] ?? 'health';
$DB = __DIR__ . '/data/platform.json';
if (!is_dir(dirname($DB))) @mkdir(dirname($DB), 0777, true);

function load_db() {
    global $DB;
    $d = file_exists($DB) ? json_decode(file_get_contents($DB), true) : null;
    if (!is_array($d)) $d = [];
    foreach (['users','sessions','websiteSessions','adminSessions','posts','comments','themes','sources','orders','deposits','messages','logs'] as $k)
        if (!isset($d[$k]) || !is_array($d[$k])) $d[$k] = [];
    foreach (['likes','shares','attempts'] as $k)
        if (!isset($d[$k]) || !is_array($d[$k])) $d[$k] = [];
    if (empty($d['settings'])) $d['settings'] = [
        'siteName' => 'CODEMMO.VN', 'heroTitle' => 'THIẾT KẾ WEBSITE MMO',
        'vietqrBank' => 'MB', 'vietqrAccount' => '0123456789', 'vietqrName' => 'CODEMMO.VN'
    ];
    return $d;
}
function save_db($d) { global $DB; file_put_contents($DB, json_encode($d, JSON_UNESCAPED_UNICODE), LOCK_EX); }
function out($d, $code = 200) { http_response_code($code); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function str_clean($v, $max = 4000) { return mb_substr(trim(str_replace("\0", '', (string)$v)), 0, $max); }
function safe_url($v) { $s = str_clean($v, 1000); return preg_match('#^(https?://|/)#i', $s) ? $s : ''; }
function req_body() {
    $raw = file_get_contents('php://input');
    $j = json_decode($raw, true);
    return is_array($j) ? $j : $_POST;
}
function pub_user($u) {
    if (!$u) return null;
    return ['id'=>$u['id'],'username'=>$u['username'],'displayName'=>$u['displayName'],
        'avatar'=>$u['avatar'] ?? '','bio'=>$u['bio'] ?? '','verified'=>!empty($u['verified']),
        'balance'=>$u['balance'] ?? 0,'created'=>$u['created'] ?? ''];
}
function session_token($payload) {
    $p = rtrim(strtr(base64_encode(json_encode($payload)), '+/', '-_'), '=');
    return $p . '.' . hash_hmac('sha256', $p, 'codemmo-php-secret-change-me');
}
function read_token($name) {
    $t = $_COOKIE[$name] ?? '';
    if (!str_contains($t, '.')) return null;
    [$p, $sig] = explode('.', $t, 2);
    if (!hash_equals(hash_hmac('sha256', $p, 'codemmo-php-secret-change-me'), $sig)) return null;
    $d = json_decode(base64_decode(strtr($p, '-_', '+/')), true);
    return ($d && ($d['exp'] ?? 0) > time()) ? $d : null;
}
function set_auth_cookie($name, $payload) {
    setcookie($name, session_token($payload + ['exp'=>time()+43200]), [
        'expires'=>time()+43200,'path'=>'/','httponly'=>true,'samesite'=>'Lax',
        'secure'=>(!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    ]);
}

$c = load_db();
$body = req_body();
$method = $_SERVER['REQUEST_METHOD'];
$adminTok = read_token('cm_session');
$userTok = read_token('cm_user');
$adm = ($adminTok && ($adminTok['role'] ?? '') === 'admin') ? true : false;
$usr = null;
if ($userTok && ($userTok['role'] ?? '') === 'user') {
    foreach ($c['users'] as $u) if ($u['id'] === ($userTok['uid'] ?? '')) { $usr = $u; break; }
}

switch ($ACTION) {
    case 'health': out(['ok'=>true,'service'=>'codemmo-php']);
    case 'boot':
        out(['settings'=>$c['settings'],'admin'=>$adm,'user'=>pub_user($usr),
            'counts'=>['posts'=>count($c['posts']),'themes'=>count($c['themes']),'sources'=>count($c['sources']),
                'users'=>count($c['users']),'comments'=>count($c['comments']),'orders'=>count($c['orders'])]]);
    case 'data': out(['admin'=>$adm,'user'=>pub_user($usr),'settings'=>$c['settings']]);
    case 'session': out(['ok'=>$adm,'user'=>$adm ? 'admin' : pub_user($usr)]);
    case 'login':
        if (str_clean($body['username'] ?? '') === 'admin' && password_verify((string)($body['password'] ?? ''),
            $c['adminHash'] ?? password_hash('Codemmo@2026', PASSWORD_DEFAULT))) {
            if (!isset($c['adminHash'])) { $c['adminHash'] = password_hash('Codemmo@2026', PASSWORD_DEFAULT); save_db($c); }
            set_auth_cookie('cm_session', ['role'=>'admin']);
            out(['ok'=>true,'user'=>'admin']);
        }
        out(['error'=>'Tài khoản hoặc mật khẩu không đúng'], 401);
    case 'logout':
        setcookie('cm_session','',['expires'=>time()-3600,'path'=>'/']);
        setcookie('cm_user','',['expires'=>time()-3600,'path'=>'/']);
        out(['ok'=>true]);
    case 'feed':
        $list = array_values(array_reverse($c['posts']));
        foreach ($list as &$p) {
            $au = null; foreach ($c['users'] as $u) if ($u['id'] === ($p['authorId'] ?? '')) { $au = $u; break; }
            $p['author'] = pub_user($au);
            $p['likeCount'] = count($c['likes']['post:'.$p['id']] ?? []);
            $p['commentCount'] = count(array_filter($c['comments'], fn($x)=>($x['target'] ?? '') === 'post:'.$p['id']));
            $p['shareCount'] = $c['shares']['post:'.$p['id']] ?? 0;
            $p['liked'] = $usr && !empty($c['likes']['post:'.$p['id']][$usr['id']]);
        }
        out(['posts'=>$list,'comments'=>array_reverse($c['comments']),'users'=>array_map('pub_user',$c['users'])]);
    case 'catalog':
        out(['items'=>array_merge($c['themes'],$c['sources']),'themes'=>$c['themes'],
            'sources'=>$c['sources'],'posts'=>array_reverse($c['posts'])]);
    case 'detail':
        $id = str_clean($_GET['id'] ?? $body['id'] ?? '', 60);
        $post = null; $item = null;
        foreach ($c['posts'] as $p) if ($p['id'] === $id) $post = $p;
        foreach (array_merge($c['themes'],$c['sources']) as $it) if ($it['id'] === $id) $item = $it;
        out(['post'=>$post,'item'=>$item,'comments'=>array_values(array_filter($c['comments'], fn($x)=>($x['target'] ?? '')===$id))]);
    case 'profile':
        $key = str_clean($_GET['id'] ?? $body['id'] ?? '', 60); $u = null;
        foreach ($c['users'] as $x) if ($x['id']===$key || $x['username']===$key) { $u=$x; break; }
        if (!$u) out(['error'=>'Không tìm thấy'], 404);
        out(['user'=>pub_user($u),'posts'=>array_values(array_filter($c['posts'],fn($p)=>($p['authorId']??'')===$u['id']))]);
    case 'auth/session': out(['user'=>pub_user($usr)]);
    case 'auth/register':
        $un = strtolower(preg_replace('/[^a-z0-9_.-]/','',str_clean($body['username'] ?? '', 30)));
        $pw = (string)($body['password'] ?? '');
        if (strlen($un)<3 || strlen($pw)<6) out(['error'=>'Tên ≥3, mật khẩu ≥6'], 400);
        foreach ($c['users'] as $u) if ($u['username']===$un) out(['error'=>'Đã tồn tại'], 409);
        $u = ['id'=>bin2hex(random_bytes(8)),'username'=>$un,'displayName'=>str_clean($body['displayName'] ?? '',60) ?: $un,
            'hash'=>password_hash($pw,PASSWORD_DEFAULT),'avatar'=>'','bio'=>'','verified'=>false,'balance'=>0,'created'=>date('c')];
        $c['users'][] = $u; save_db($c);
        set_auth_cookie('cm_user', ['role'=>'user','uid'=>$u['id']]);
        out(['ok'=>true,'user'=>pub_user($u)]);
    case 'auth/login':
        foreach ($c['users'] as $u) if ($u['username']===strtolower(str_clean($body['username'] ?? '',30)) &&
            password_verify((string)($body['password'] ?? ''), $u['hash'])) {
            set_auth_cookie('cm_user', ['role'=>'user','uid'=>$u['id']]); out(['ok'=>true,'user'=>pub_user($u)]);
        }
        out(['error'=>'Sai tài khoản/mật khẩu'], 401);
    case 'auth/profile':
        if (!$usr) out(['error'=>'Vui lòng đăng nhập'], 401);
        foreach ($c['users'] as &$u) if ($u['id']===$usr['id']) {
            if (!empty($body['displayName'])) $u['displayName']=str_clean($body['displayName'],60);
            $u['bio']=str_clean($body['bio'] ?? '',300);
            $u['avatar']=safe_url($body['avatar'] ?? '') ?: ($u['avatar'] ?? '');
            $usr=$u;
        }
        save_db($c); out(['ok'=>true,'user'=>pub_user($usr)]);
    case 'post/create':
        if (!$usr) out(['error'=>'Vui lòng đăng nhập'], 401);
        $p = ['id'=>bin2hex(random_bytes(8)),'type'=>str_clean($body['type'] ?? 'post',20),
            'authorId'=>$usr['id'],'content'=>str_clean($body['content'] ?? '',6000),'image'=>safe_url($body['image'] ?? ''),
            'created'=>time()];
        $c['posts'][] = $p; save_db($c); out(['ok'=>true,'post'=>$p]);
    case 'comment/add':
        if (!$usr) out(['error'=>'Vui lòng đăng nhập'], 401);
        $x = ['id'=>bin2hex(random_bytes(8)),'target'=>str_clean($body['target'] ?? '',100),
            'authorId'=>$usr['id'],'text'=>str_clean($body['text'] ?? '',1500),'created'=>time()];
        $c['comments'][] = $x; save_db($c); out(['ok'=>true,'comment'=>$x]);
    case 'react':
        if (!$usr) out(['error'=>'Vui lòng đăng nhập'], 401);
        $t = str_clean($body['target'] ?? '', 100); $k = ($body['kind'] ?? '')==='share' ? 'shares':'likes';
        $b = $c[$k][$t] ?? []; $on = !isset($b[$usr['id']]);
        if ($on) $b[$usr['id']]=time(); else unset($b[$usr['id']]);
        $c[$k][$t]=$b; if ($k==='shares' && $on) $c['shares'][$t]=($c['shares'][$t] ?? 0)+1;
        save_db($c); out(['ok'=>true,'active'=>$on,'count'=>count($b)]);
    case 'listing/create':
        if (!$usr) out(['error'=>'Vui lòng đăng nhập'], 401);
        $arr = ($body['kind'] ?? '')==='source' ? 'sources':'themes';
        $it = ['id'=>bin2hex(random_bytes(8)),'authorId'=>$usr['id'],'title'=>str_clean($body['title'] ?? '',160),
            'description'=>str_clean($body['description'] ?? '',5000),'price'=>max(0,(int)($body['price'] ?? 0)),
            'demoUrl'=>safe_url($body['demoUrl'] ?? ''),'cover'=>safe_url($body['cover'] ?? ''),
            'fileUrl'=>safe_url($body['fileUrl'] ?? ''),'status'=>'pending','created'=>time()];
        $c[$arr][] = $it; save_db($c); out(['ok'=>true,'item'=>$it]);
    case 'wallet':
        if (!$usr) out(['error'=>'Vui lòng đăng nhập'], 401);
        out(['balance'=>$usr['balance'] ?? 0,'deposits'=>array_values(array_filter($c['deposits'],fn($x)=>($x['userId']??'')===$usr['id'])),
            'orders'=>array_values(array_filter($c['orders'],fn($x)=>($x['userId']??'')===$usr['id'])),'bank'=>$c['settings']]);
    case 'deposit/create':
        if (!$usr) out(['error'=>'Vui lòng đăng nhập'], 401);
        $amt = (int)($body['amount'] ?? 0);
        if ($amt<10000 || $amt>50000000) out(['error'=>'Số tiền 10k - 50 triệu'], 400);
        $d = ['id'=>bin2hex(random_bytes(8)),'userId'=>$usr['id'],'amount'=>$amt,'status'=>'pending',
            'created'=>time(),'note'=>'Nạp VietQR '.bin2hex(random_bytes(4))];
        $c['deposits'][] = $d; save_db($c);
        $qr = 'https://img.vietqr.io/image/'.rawurlencode($c['settings']['vietqrBank']).'-'.
            rawurlencode($c['settings']['vietqrAccount']).'-compact2.png?amount='.$amt.
            '&addInfo='.rawurlencode($d['note']).'&accountName='.rawurlencode($c['settings']['vietqrName']);
        out(['ok'=>true,'deposit'=>$d,'qrUrl'=>$qr,'bank'=>$c['settings']]);
    case 'deposit/confirm':
        if (!$usr) out(['error'=>'Vui lòng đăng nhập'], 401);
        foreach ($c['deposits'] as &$d) if ($d['id']===($body['id']??'') && $d['userId']===$usr['id']) $d['status']='awaiting_verify';
        save_db($c); out(['ok'=>true]);
    case 'order/buy':
        if (!$usr) out(['error'=>'Vui lòng đăng nhập'], 401);
        foreach (array_merge($c['themes'],$c['sources']) as &$it) {
            if ($it['id']===($body['id']??'') && ($it['status']??'')==='approved' && ($usr['balance']??0)>=$it['price']) {
                foreach ($c['users'] as &$u) if ($u['id']===$usr['id']) { $u['balance']-= $it['price']; $usr=$u; }
                $c['orders'][] = ['id'=>bin2hex(random_bytes(8)),'userId'=>$usr['id'],'title'=>$it['title'],'amount'=>$it['price'],'created'=>time()];
                save_db($c); out(['ok'=>true,'balance'=>$usr['balance'],'fileUrl'=>$it['fileUrl'] ?? '']);
            }
        }
        out(['error'=>'Số dư không đủ hoặc sản phẩm chưa duyệt'], 400);
    case 'admin/overview':
        if (!$adm) out(['error'=>'Cần Admin'], 401);
        out(['counts'=>['posts'=>count($c['posts']),'themes'=>count($c['themes']),'sources'=>count($c['sources']),
            'users'=>count($c['users']),'orders'=>count($c['orders']),'revenue'=>array_sum(array_column($c['orders'],'amount'))],
            'recent'=>array_slice(array_reverse($c['logs']),0,12),
            'chart'=>[count($c['posts']),count($c['users']),count($c['themes']),count($c['sources']),count($c['orders']),count($c['deposits'])]]);
    case 'section':
        if (!$adm) out(['error'=>'Cần Admin'], 401);
        foreach (($body['data'] ?? []) as $k=>$v) $c['settings'][$k]=str_clean($v,1000);
        save_db($c); out(['ok'=>true,'data'=>$c['settings']]);
    case 'admin/posts':
        if (!$adm) out(['error'=>'Cần Admin'], 401);
        out(['posts'=>array_reverse($c['posts']),'comments'=>array_reverse($c['comments'])]);
    case 'admin/post/create':
        if (!$adm) out(['error'=>'Cần Admin'], 401);
        $p=['id'=>bin2hex(random_bytes(8)),'type'=>str_clean($body['type'] ?? 'article',20),'authorId'=>'admin',
            'title'=>str_clean($body['title'] ?? '',200),'content'=>str_clean($body['content'] ?? '',20000),
            'image'=>safe_url($body['image'] ?? ''),'created'=>time()];
        $c['posts'][]=$p; save_db($c); out(['ok'=>true,'post'=>$p]);
    case 'post/delete':
        if (!$adm) out(['error'=>'Cần Admin'], 401);
        $c['posts']=array_values(array_filter($c['posts'],fn($x)=>$x['id']!==($body['id']??''))); save_db($c); out(['ok'=>true]);
    case 'admin/listings':
        if (!$adm) out(['error'=>'Cần Admin'], 401);
        out(['themes'=>$c['themes'],'sources'=>$c['sources']]);
    case 'admin/listing/create':
    case 'admin/listing/moderate':
        if (!$adm) out(['error'=>'Cần Admin'], 401);
        if ($ACTION==='admin/listing/create') {
            $arr = ($body['kind'] ?? '')==='source' ? 'sources':'themes';
            $it=['id'=>bin2hex(random_bytes(8)),'authorId'=>'admin','title'=>str_clean($body['title'] ?? '',160),
                'description'=>str_clean($body['description'] ?? '',5000),'price'=>max(0,(int)($body['price'] ?? 0)),
                'demoUrl'=>safe_url($body['demoUrl'] ?? ''),'fileUrl'=>safe_url($body['fileUrl'] ?? ''),
                'status'=>'approved','created'=>time()];
            $c[$arr][]=$it; save_db($c); out(['ok'=>true,'item'=>$it]);
        }
        $arr = ($body['kind'] ?? '')==='source' ? 'sources':'themes';
        foreach ($c[$arr] as &$it) if ($it['id']===($body['id']??'')) $it['status']=str_clean($body['status'] ?? 'approved',20);
        save_db($c); out(['ok'=>true]);
    case 'admin/users':
        if (!$adm) out(['error'=>'Cần Admin'], 401);
        out(['users'=>array_map('pub_user',$c['users']),'deposits'=>array_reverse($c['deposits']),'orders'=>array_reverse($c['orders'])]);
    case 'admin/user/update':
        if (!$adm) out(['error'=>'Cần Admin'], 401);
        foreach ($c['users'] as &$u) if ($u['id']===($body['id']??'')) {
            if (isset($body['verified'])) $u['verified']=(bool)$body['verified'];
            if (isset($body['banned'])) $u['banned']=(bool)$body['banned'];
            if (isset($body['balance'])) $u['balance']=max(0,(int)$body['balance']);
            out(['ok'=>true,'user'=>pub_user($u)]);
        }
        out(['error'=>'Không tìm thấy'], 404);
    case 'admin/deposit/moderate':
        if (!$adm) out(['error'=>'Cần Admin'], 401);
        foreach ($c['deposits'] as &$d) if ($d['id']===($body['id']??'')) {
            $d['status']=str_clean($body['status'] ?? 'approved',20);
            if ($d['status']==='approved') foreach ($c['users'] as &$u) if ($u['id']===$d['userId']) $u['balance']=($u['balance'] ?? 0)+$d['amount'];
            save_db($c); out(['ok'=>true,'deposit'=>$d]);
        }
        out(['error'=>'Không tìm thấy'], 404);
    case 'messages':
        if (!$usr) out(['error'=>'Vui lòng đăng nhập'], 401);
        out(['messages'=>array_slice($c['messages'],-300)]);
    case 'messages/send':
        if (!$usr) out(['error'=>'Vui lòng đăng nhập'], 401);
        $m=['id'=>bin2hex(random_bytes(8)),'from'=>$usr['id'],'to'=>str_clean($body['to'] ?? '',60),
            'text'=>str_clean($body['text'] ?? '',1500),'created'=>time()];
        $c['messages'][]=$m; save_db($c); out(['ok'=>true,'message'=>$m]);
    case 'security': if (!$adm) out(['error'=>'Cần Admin'],401); out(['security'=>['totpEnabled'=>false,'passwordChanged'=>false]]);
    case 'sessions': if (!$adm) out(['error'=>'Cần Admin'],401); out(['sessions'=>[]]);
    case 'logs': if (!$adm) out(['error'=>'Cần Admin'],401); out(['logs'=>array_reverse($c['logs'])]);
    default: out(['error'=>'Không tìm thấy endpoint'], 404);
}
