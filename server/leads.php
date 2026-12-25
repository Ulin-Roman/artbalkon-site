<?php
declare(strict_types=1);

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function reply(int $status, array $result): void
{
    http_response_code($status);
    echo json_encode($result, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    reply(405, ['ok' => false, 'message' => 'Используйте форму сайта.']);
}
if (!in_array($_SERVER['HTTP_ORIGIN'] ?? '', ['https://artbalkon.site', 'https://www.artbalkon.site'], true)) {
    reply(403, ['ok' => false, 'message' => 'Отправьте заявку с сайта artbalkon.site.']);
}

try {
    $type = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '', 2)[0]));
    if ($type !== 'application/json') {
        throw new InvalidArgumentException('Некорректная заявка.');
    }
    $limit = 10240;
    if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > $limit) {
        throw new InvalidArgumentException('Заявка слишком большая.');
    }
    $body = file_get_contents('php://input', false, null, 0, $limit + 1);
    if ($body === false) {
        throw new RuntimeException('Request body unavailable');
    }
    if (strlen($body) > $limit) {
        throw new InvalidArgumentException('Заявка слишком большая.');
    }
    try {
        $payload = json_decode($body, true, 32, JSON_THROW_ON_ERROR);
    } catch (JsonException $error) {
        throw new InvalidArgumentException('Некорректная заявка.');
    }

    require __DIR__ . '/mail-lib.php';
    $options = json_decode(file_get_contents(__DIR__ . '/lead-options.json'), true, 32, JSON_THROW_ON_ERROR);
    $lead = normalize_mail_lead($payload, $options);
    $send = static function (string $recipient, string $subject, string $body, array $headers): bool {
        return function_exists('mail') && @mail($recipient, $subject, $body, $headers);
    };
    reply(200, deliver_mail_lead($lead, $send, lead_storage(), $_SERVER['REMOTE_ADDR'] ?? 'unknown'));
} catch (InvalidArgumentException $error) {
    reply(400, ['ok' => false, 'message' => $error->getMessage()]);
} catch (Throwable $error) {
    reply(503, ['ok' => false, 'message' => 'Не удалось отправить заявку. Попробуйте ещё раз или позвоните нам.']);
}
