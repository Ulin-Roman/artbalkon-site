<?php
require __DIR__.'/../server/mail-lib.php';
function check($condition,$message) { if (!$condition) throw new RuntimeException($message); }
function fails($callback,$type) { try { $callback(); } catch (Throwable $e) { check($e instanceof $type,'Wrong exception: '.get_class($e)); return; } throw new RuntimeException('Expected rejection'); }
$options = ['service'=>['Остекление'],'object'=>['Балкон'],'timing'=>['Пока выбираю'],'gift'=>['Тёплый пол']];
$base = ['requestId'=>'12345678-1234-1234-1234-123456789abc','form'=>'callback','name'=>'Тест','phone'=>'+7 (999) 123-45-67','consent'=>true,'page'=>'/','attribution'=>['utm_source'=>'test']];
$dir = sys_get_temp_dir().'/artbalkon-mail-test-'.bin2hex(random_bytes(8)); mkdir($dir,0700);
$calls = [];
$sender = function($to,$subject,$body,$headers) use (&$calls) { $calls[]=[$to,$subject,base64_decode($body),$headers]; return true; };
try {
    foreach (['+7 (999) 999-99-98','8 (999) 989-99-99','9000000000','+7 (777) 777-77-77'] as $phone) {
        $invalid=$base; $invalid['phone']=$phone;
        fails(fn()=>normalize_mail_lead($invalid,$options),InvalidArgumentException::class);
    }
    foreach (['+7 (999) 999-99-88','8 (999) 999-99-87','7777777799'] as $phone) {
        $valid=$base; $valid['phone']=$phone;
        check(normalize_mail_lead($valid,$options)['phone']==='+7'.substr(preg_replace('/\D/','',$phone),-10),'Eight repeated digits must pass');
    }
    foreach (['callback','contact','quiz','project','gift'] as $index=>$kind) {
        $input = $base; $input['requestId'] = sprintf('12345678-1234-1234-1234-%012d',$index+1);
        $input['form'] = in_array($kind,['project','gift']) ? 'transformation' : $kind;
        if ($input['form'] === 'quiz') $input += ['service'=>'Остекление','object'=>'Балкон','timing'=>'Пока выбираю','gift'=>'Тёплый пол','size'=>'3 метра'];
        if ($input['form'] === 'transformation') $input['project'] = $kind === 'gift' ? 'Тёплый пол' : 'Лоджия с рабочим местом';
        $input['recipient'] = 'attacker@example.org';
        foreach (['9999999999','Роман3','１２３','Ли٢','---'] as $name) {
            $invalid=$input; $invalid['name']=$name;
            fails(fn()=>normalize_mail_lead($invalid,$options),InvalidArgumentException::class);
        }
        foreach (['Анна-Мария','Пётр Иванов','O’Connor'] as $name) {
            $named=$input; $named['name']=$name;
            check(normalize_mail_lead($named,$options)['name']===$name,'Valid name rejected');
        }
        $lead = normalize_mail_lead($input,$options);
        check(deliver_mail_lead($lead,$sender,$dir,'127.0.0.1')['ok'],'Form not accepted');
        check(deliver_mail_lead($lead,$sender,$dir,'127.0.0.1')['ok'],'Duplicate failed');
        check(count($calls) === $index+1,'Duplicate sent twice');
        check($calls[$index][0] === 'balkonart@yandex.ru','Wrong recipient');
        check(str_contains($calls[$index][2],'Телефон: +79991234567'),'Phone missing');
        check(str_contains($calls[$index][2],'utm_source: test'),'Attribution missing');
        if ($kind === 'gift') check(str_contains($calls[$index][2],'Тёплый пол'),'Gift missing');
    }
    foreach (['consent'=>false,'website'=>'bot','phone'=>'0000000000','requestId'=>'bad','name'=>'','form'=>'unknown','attribution'=>'bad'] as $key=>$value) {
        $invalid = $base; $invalid[$key]=$value;
        fails(fn()=>normalize_mail_lead($invalid,$options),InvalidArgumentException::class);
    }
    $popup = $base; $popup['form']='callback-popup'; unset($popup['name']);
    fails(fn()=>normalize_mail_lead($popup+['name'=>'123'],$options),InvalidArgumentException::class);
    foreach (['exit-intent','scroll-end','time-on-site'] as $index=>$trigger) {
        $popup['requestId'] = sprintf('bbbbbbbb-1234-1234-1234-%012d',$index+1); $popup['trigger']=$trigger;
        $lead=normalize_mail_lead($popup,$options);
        check(!array_key_exists('name',$lead),'Popup fabricated a name');
        check($lead['trigger']===$trigger,'Popup trigger missing');
        $before=count($calls); check(deliver_mail_lead($lead,$sender,$dir,'127.0.0.4')['ok'],'Phone-only popup rejected');
        check(deliver_mail_lead($lead,$sender,$dir,'127.0.0.4')['ok'],'Popup duplicate rejected');
        check(count($calls)===$before+1,'Popup sent twice');
        $mail=$calls[$before][2];
        check(str_contains($mail,'Форма: Обратный звонок — всплывающее окно'),'Popup form missing');
        check(str_contains($mail,'Имя: Не указано'),'Popup blank name not labeled');
        check(str_contains($mail,'Условие показа: '),'Popup trigger not labeled');
    }
    foreach (['callback','contact','quiz','transformation'] as $form) {
        $invalid=$base; $invalid['form']=$form; unset($invalid['name']);
        fails(fn()=>normalize_mail_lead($invalid,$options),InvalidArgumentException::class);
    }
    foreach ([['consent',false],['website','bot'],['phone','123'],['name',null],['name',1],['name',str_repeat('x',71)],['trigger','unknown'],['trigger',null],['calculation','Размеры']] as [$key,$value]) {
        $invalid=$popup; $invalid[$key]=$value;
        fails(fn()=>normalize_mail_lead($invalid,$options),InvalidArgumentException::class);
    }
    foreach (['','   '] as $name) { $input=$popup; $input['name']=$name; check(!array_key_exists('name',normalize_mail_lead($input,$options)),'Blank name stored'); }
    $input=$popup; $input['name']='  Анна  '; check(normalize_mail_lead($input,$options)['name']==='Анна','Optional name lost');
    $invalid=$base; $invalid['trigger']='exit-intent'; fails(fn()=>normalize_mail_lead($invalid,$options),InvalidArgumentException::class);
    $quiz = $base; $quiz['form']='quiz';
    fails(fn()=>normalize_mail_lead($quiz,$options),InvalidArgumentException::class);
    $estimate = $quiz + ['variant'=>'inline-estimate','service'=>'Остекление','object'=>'Балкон','timing'=>'Пока выбираю','gift'=>'Тёплый пол','detail'=>'Зона отдыха'];
    $estimate['requestId']='cccccccc-1234-1234-1234-123456789abc';
    unset($estimate['name']);
    $lead = normalize_mail_lead($estimate,$options);
    check(!array_key_exists('name',$lead),'Estimate fabricated a name');
    $before=count($calls);
    check(deliver_mail_lead($lead,$sender,$dir,'127.0.0.5')['ok'],'Phone-only estimate rejected');
    $mail=$calls[$before][2];
    check(!str_contains($mail,'Имя:') && str_contains($mail,'Телефон: +79991234567'),'Invalid estimate contacts');
    check(str_contains($mail,'Тёплый пол') && str_contains($mail,'Зона отдыха'),'Missing estimate answers');
    foreach (['variant','phone','consent','object','timing','detail','gift'] as $key) {
        $invalid=$estimate; unset($invalid[$key]);
        fails(fn()=>normalize_mail_lead($invalid,$options),InvalidArgumentException::class);
    }
    foreach (['phone'=>'123','consent'=>false,'website'=>'bot','form'=>'callback','trigger'=>'exit-intent'] as $key=>$value) {
        $invalid=$estimate; $invalid[$key]=$value;
        fails(fn()=>normalize_mail_lead($invalid,$options),InvalidArgumentException::class);
    }
    $mini=$base+['variant'=>'mini-estimate','calculation'=>'Лоджия · Отделка · Длина 3–4 м · Москва · В течение месяца · Telegram'];
    $mini['requestId']='dddddddd-1234-1234-1234-123456789abc';
    unset($mini['name']);
    $lead=normalize_mail_lead($mini,$options);
    check(!isset($lead['name']),'Floating estimate fabricated a name');
    $before=count($calls);
    check(deliver_mail_lead($lead,$sender,$dir,'127.0.0.6')['ok'],'Floating estimate rejected');
    check(str_contains($calls[$before][2],$mini['calculation']),'Floating estimate answers missing');
    foreach (['variant','calculation','phone','consent'] as $key) {
        $invalid=$mini; unset($invalid[$key]);
        fails(fn()=>normalize_mail_lead($invalid,$options),InvalidArgumentException::class);
    }
    $lead = normalize_mail_lead($base,$options);
    fails(fn()=>deliver_mail_lead($lead,fn()=>false,$dir,'127.0.0.2'),RuntimeException::class);
    check(deliver_mail_lead($lead,$sender,$dir,'127.0.0.2')['ok'],'Retry after mail failure failed');
    $lead['name']='Changed';
    fails(fn()=>deliver_mail_lead($lead,$sender,$dir,'127.0.0.2'),InvalidArgumentException::class);
    $journal=file_get_contents($dir.'/journal.json');
    check(!str_contains($journal,'79991234567') && !str_contains($journal,'Тест'),'Personal data retained');
    for ($n=0;$n<10;$n++) {
        $input=$base; $input['requestId']=sprintf('aaaaaaaa-1234-1234-1234-%012d',$n);
        $lead=normalize_mail_lead($input,$options);
        fails(fn()=>deliver_mail_lead($lead,fn()=>false,$dir,'127.0.0.3'),RuntimeException::class);
    }
    $before=count($calls);
    fails(fn()=>deliver_mail_lead($lead,$sender,$dir,'127.0.0.3'),RuntimeException::class);
    check(count($calls)===$before,'Rate limit did not stop mail');
    // An entry recorded before this release must suppress the same retry.
    $oldLead = normalize_mail_lead($base, $options);
    $history = ['id:'.$oldLead['requestId'] => [
        'time' => time(), 'ip' => hash('sha256', '127.0.0.1'), 'sent' => true,
        'fingerprint' => hash('sha256', json_encode($oldLead, JSON_UNESCAPED_UNICODE)),
    ]];
    $journalPath = $dir.'/journal.json';
    file_put_contents($journalPath, json_encode($history, JSON_THROW_ON_ERROR));
    check(deliver_mail_lead($oldLead, $sender, $dir, '127.0.0.10')['ok'], 'Existing receipt not found');
    check(count($calls) === $before, 'Resent an acknowledged lead');
    foreach (['{', 'null', '{"id:broken":{"sent":true}}', ''] as $broken) {
        file_put_contents($journalPath, $broken);
        fails(fn()=>deliver_mail_lead($oldLead, $sender, $dir, '127.0.0.10'),
            $broken === '{' ? JsonException::class : RuntimeException::class);
        check(file_get_contents($journalPath) === $broken, 'Overwrote invalid journal');
        check(count($calls) === $before, 'Sent without a valid journal');
    }
    echo "Mail handler: five original form flows, phone-only estimate and popup, recipient, validation, retry, duplicate and rate limit checks passed.\n";
} finally { foreach(glob($dir.'/*') as $file) unlink($file); rmdir($dir); }
