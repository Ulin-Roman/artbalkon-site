<?php
declare(strict_types=1);

namespace ArtBalkon\Forms {
    use InvalidArgumentException;
    use RuntimeException;

    final class Input
    {
        private const FORMS = ['callback', 'callback-popup', 'contact', 'quiz', 'transformation'];
        private const SOURCES = [
            'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
            'yclid', 'landing', 'referrer',
        ];
        private const REQUEST_ID = '/\A[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}\z/i';
        private const MISSING_QUIZ = 'Ответьте на все вопросы расчёта.';

        private static function text($raw, int $limit): string
        {
            if (!is_string($raw) || !preg_match('//u', $raw) || preg_match('/[\x00-\x08\x0b\x0c\x0e-\x1f]/', $raw)) {
                throw new InvalidArgumentException('Некорректное поле заявки.');
            }
            if (preg_match_all('/./us', $raw) > $limit) {
                throw new InvalidArgumentException('Слишком длинное поле заявки.');
            }
            return trim($raw);
        }

        private static function required($raw, int $limit, string $message): string
        {
            $value = self::text($raw, $limit);
            if ($value === '') {
                throw new InvalidArgumentException($message);
            }
            return $value;
        }

        private static function phone($raw): string
        {
            $number = preg_replace('/\D/', '', self::text($raw, 30));
            if (strlen($number) === 10) {
                $number = '7' . $number;
            }
            if (!preg_match('/\A[78]\d{10}\z/', $number) || max(count_chars(substr($number, 1), 1)) >= 9) {
                throw new InvalidArgumentException('Проверьте номер телефона.');
            }
            return '+7' . substr($number, 1);
        }

        private static function attribution($raw): array
        {
            if (!is_array($raw)) {
                throw new InvalidArgumentException('Некорректный источник заявки.');
            }
            $result = [];
            foreach (self::SOURCES as $key) {
                if (isset($raw[$key])) {
                    $result[$key] = self::text($raw[$key], 300);
                }
            }
            return $result;
        }

        private static function quiz(array $raw, array $choices): array
        {
            $result = [];
            foreach (['service', 'object', 'timing', 'gift'] as $key) {
                if ($key === 'gift' && !isset($raw[$key])) {
                    continue;
                }
                if (!isset($choices[$key]) || !is_array($choices[$key])) {
                    throw new RuntimeException('Form choices unavailable');
                }
                if (!in_array($raw[$key] ?? null, $choices[$key], true)) {
                    throw new InvalidArgumentException($key === 'gift' ? 'Выберите подарок.' : self::MISSING_QUIZ);
                }
                $result[$key] = $raw[$key];
            }
            foreach (['size' => 100, 'detail' => 150] as $key => $limit) {
                if (isset($raw[$key])) {
                    $result[$key] = self::required($raw[$key], $limit, 'Уточните выбранный вариант.');
                }
            }
            return $result;
        }

        public static function read($raw, array $choices): array
        {
            if (!is_array($raw) || ($raw['consent'] ?? null) !== true || !empty($raw['website'])) {
                throw new InvalidArgumentException('Проверьте поля и согласие на обработку данных.');
            }
            $form = $raw['form'] ?? '';
            if (!in_array($form, self::FORMS, true)) {
                throw new InvalidArgumentException('Неизвестная форма.');
            }
            $variant = $raw['variant'] ?? null;
            $estimate = $form === 'quiz' && $variant === 'inline-estimate';
            $mini = $form === 'callback' && $variant === 'mini-estimate' && isset($raw['calculation']);
            if ($estimate && !isset($raw['detail'], $raw['gift'])) {
                throw new InvalidArgumentException(self::MISSING_QUIZ);
            }
            $name = self::text(array_key_exists('name', $raw) ? $raw['name'] : '', 70);
            if ($name === '' && $form !== 'callback-popup' && !$estimate && !$mini) {
                throw new InvalidArgumentException('Укажите имя.');
            }
            if ($name !== '' && (!preg_match('/\p{L}/u', $name) || preg_match('/\p{N}/u', $name))) {
                throw new InvalidArgumentException('Укажите имя без цифр.');
            }
            $phone = self::phone($raw['phone'] ?? null);
            $id = $raw['requestId'] ?? '';
            if (!is_string($id) || !preg_match(self::REQUEST_ID, $id)) {
                throw new InvalidArgumentException('Обновите страницу и попробуйте ещё раз.');
            }

            // Field order is part of the fingerprint kept by the existing journal.
            $lead = ['requestId' => strtolower($id), 'form' => $form];
            if ($name !== '') {
                $lead['name'] = $name;
            }
            $lead += [
                'phone' => $phone, 'consent' => true, 'consentVersion' => '2026-09-16',
                'page' => self::text($raw['page'] ?? '/', 500),
            ];
            if (array_key_exists('trigger', $raw)) {
                if ($form !== 'callback-popup' || !in_array($raw['trigger'], array_keys(Message::TRIGGERS), true)) {
                    throw new InvalidArgumentException('Некорректное условие показа формы.');
                }
                $lead['trigger'] = $raw['trigger'];
            }
            if (isset($raw['calculation'])) {
                if ($form !== 'callback') {
                    throw new InvalidArgumentException('Некорректные параметры расчёта.');
                }
                $lead['calculation'] = self::required($raw['calculation'], 2000, 'Укажите параметры расчёта.');
            }
            if ($form === 'transformation') {
                $lead['project'] = self::required($raw['project'] ?? null, 300, 'Выберите работу для заявки.');
            } elseif ($form === 'quiz') {
                $lead += self::quiz($raw, $choices);
            }
            $lead['attribution'] = self::attribution($raw['attribution'] ?? []);
            return $lead;
        }
    }

    final class Message
    {
        public const TRIGGERS = [
            'exit-intent' => 'Попытка закрыть сайт',
            'scroll-end' => 'Прокрутка 70% страницы',
            'time-on-site' => '30 секунд на сайте',
        ];
        private const RECIPIENT = 'balkonart@yandex.ru';
        private const HEADERS = [
            'From' => 'ArtBalkon <forms@artbalkon.site>',
            'MIME-Version' => '1.0',
            'Content-Type' => 'text/plain; charset=UTF-8',
            'Content-Transfer-Encoding' => 'base64',
        ];
        private const LABELS = [
            'form' => 'Форма', 'trigger' => 'Условие показа', 'name' => 'Имя', 'phone' => 'Телефон',
            'service' => 'Услуга', 'object' => 'Объект', 'timing' => 'Срок', 'gift' => 'Подарок',
            'project' => 'Работа / подарок', 'size' => 'Размер', 'detail' => 'Уточнение',
            'calculation' => 'Калькулятор — размеры и материалы', 'page' => 'Страница',
            'requestId' => 'Номер заявки', 'consentVersion' => 'Версия согласия',
        ];

        public static function send(array $fields, callable $transport): void
        {
            if ($fields['form'] === 'callback-popup') {
                $fields['form'] = 'Обратный звонок — всплывающее окно';
                $fields['name'] = $fields['name'] ?? 'Не указано';
            }
            if (isset($fields['trigger'])) {
                $fields['trigger'] = self::TRIGGERS[$fields['trigger']];
            }
            $lines = ['Заявка с artbalkon.site', 'Дата: ' . gmdate('c'), 'Согласие на обработку данных: получено'];
            foreach (self::LABELS as $field => $label) {
                if (isset($fields[$field])) {
                    $lines[] = $label . ': ' . $fields[$field];
                }
            }
            foreach ($fields['attribution'] as $label => $value) {
                $lines[] = $label . ': ' . $value;
            }
            $subject = '=?UTF-8?B?' . base64_encode('Новая заявка ArtBalkon') . '?=';
            $body = chunk_split(base64_encode(implode("\r\n", $lines)), 76, "\r\n");
            if (!$transport(self::RECIPIENT, $subject, $body, self::HEADERS)) {
                throw new RuntimeException('Mail unavailable');
            }
        }
    }

    /**
     * A request keeps its stripe during delivery. Other requests only have to
     * wait for the journal update, never for a different customer's mail server.
     * The journal format and location also work across a rolling deployment.
     */
    final class Journal
    {
        private $directory;
        private const TTL = 86400;
        private const WINDOW = 600;
        private const RATE = 10;
        private const CAP = 10000;

        public function __construct(string $directory)
        {
            if (!is_dir($directory) || is_link($directory)) {
                throw new RuntimeException('Invalid storage directory');
            }
            $this->directory = $directory;
        }

        public static function directory(): string
        {
            $directory = sys_get_temp_dir() . '/artbalkon-mail-' . substr(hash('sha256', __DIR__), 0, 20);
            if (!is_dir($directory) && !@mkdir($directory, 0700, true) && !is_dir($directory)) {
                throw new RuntimeException('Storage unavailable');
            }
            return $directory;
        }

        private function locked(string $name, callable $work)
        {
            $path = $this->directory . '/' . $name . '.lock';
            $file = is_link($path) ? false : fopen($path, 'c+b');
            if (!$file) {
                throw new RuntimeException('Cannot open lock');
            }
            try {
                if (!flock($file, LOCK_EX)) {
                    throw new RuntimeException('Cannot lock journal');
                }
                return $work();
            } finally {
                fclose($file);
            }
        }

        private function replace(string $path, array $records): void
        {
            $json = json_encode($records, JSON_THROW_ON_ERROR);
            $temp = $this->directory . '/next-' . bin2hex(random_bytes(12));
            $file = fopen($temp, 'xb');
            if (!$file) {
                throw new RuntimeException('Cannot create journal file');
            }
            try {
                if (!chmod($temp, 0600) || fwrite($file, $json) !== strlen($json) || !fflush($file)) {
                    throw new RuntimeException('Cannot store journal');
                }
                if (function_exists('fsync') && !fsync($file)) {
                    throw new RuntimeException('Cannot sync journal');
                }
                fclose($file);
                $file = null;
                if (!rename($temp, $path)) {
                    throw new RuntimeException('Cannot commit journal');
                }
            } finally {
                if (is_resource($file)) {
                    fclose($file);
                }
                if (is_file($temp)) {
                    @unlink($temp);
                }
            }
        }

        private function change(callable $edit): bool
        {
            return $this->locked('journal', function () use ($edit) {
                $path = $this->directory . '/journal.json';
                clearstatcache(true, $path);
                if (is_link($path)) {
                    throw new RuntimeException('Invalid journal');
                }
                $rows = [];
                if (file_exists($path)) {
                    // A request from the preceding release may still hold its
                    // exclusive lock on journal.json during a rolling update.
                    $stream = fopen($path, 'rb');
                    if (!$stream) {
                        throw new RuntimeException('Cannot open journal');
                    }
                    try {
                        if (!flock($stream, LOCK_SH)) {
                            throw new RuntimeException('Cannot lock existing journal');
                        }
                        $raw = stream_get_contents($stream);
                    } finally {
                        fclose($stream);
                    }
                    if ($raw === false || $raw === '') {
                        throw new RuntimeException('Cannot read existing journal');
                    }
                    $rows = json_decode($raw, true, 16, JSON_THROW_ON_ERROR);
                    if (!is_array($rows)) {
                        throw new RuntimeException('Invalid journal');
                    }
                }
                $now = time();
                foreach ($rows as $key => $row) {
                    if (!is_int($row['time'] ?? null) || !is_string($row['ip'] ?? null) || !is_bool($row['sent'] ?? null)) {
                        throw new RuntimeException('Invalid journal row');
                    }
                    if ($row['time'] < $now - self::TTL) {
                        unset($rows[$key]);
                    }
                }
                if (!$edit($rows, $now)) {
                    return false;
                }
                $this->replace($path, $rows);
                return true;
            });
        }

        public function send(array $lead, callable $sender, string $address): array
        {
            $id = $lead['requestId'];
            $key = 'id:' . $id;
            $ip = hash('sha256', $address);
            $fingerprint = hash('sha256', json_encode($lead, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
            $stripe = 'request-' . (hexdec(substr(hash('sha256', $id), 0, 2)) % 64);
            return $this->locked($stripe, function () use ($id, $key, $ip, $fingerprint, $lead, $sender) {
                $reserved = $this->change(static function (array &$rows, int $now) use ($key, $ip, $fingerprint) {
                    if (isset($rows[$key])) {
                        if (!$rows[$key]['sent'] || ($rows[$key]['fingerprint'] ?? null) !== $fingerprint) {
                            throw new InvalidArgumentException('Эта заявка уже отправлена. Обновите страницу для новой заявки.');
                        }
                        return false;
                    }
                    $attempts = 0;
                    foreach ($rows as $row) {
                        if (!$row['sent'] && $row['ip'] === $ip && $row['time'] >= $now - self::WINDOW) {
                            $attempts++;
                        }
                    }
                    if ($attempts >= self::RATE || count($rows) >= self::CAP) {
                        throw new RuntimeException('Rate limit');
                    }
                    $rows['attempt:' . bin2hex(random_bytes(8))] = ['time' => $now, 'ip' => $ip, 'sent' => false];
                    return true;
                });

                if ($reserved) {
                    Message::send($lead, $sender);
                    $this->change(static function (array &$rows, int $now) use ($key, $ip, $fingerprint) {
                        $rows[$key] = ['time' => $now, 'ip' => $ip, 'sent' => true, 'fingerprint' => $fingerprint];
                        return true;
                    });
                }
                return ['ok' => true, 'id' => $id, 'mode' => 'live'];
            });
        }
    }
}

namespace {
    // Stable functions keep either upload order compatible with the previous entry point.
    function normalize_mail_lead($input, array $options): array
    {
        return \ArtBalkon\Forms\Input::read($input, $options);
    }

    function lead_storage(): string
    {
        return \ArtBalkon\Forms\Journal::directory();
    }

    function deliver_mail_lead(array $lead, callable $sender, string $directory, string $ip): array
    {
        return (new \ArtBalkon\Forms\Journal($directory))->send($lead, $sender, $ip);
    }
}
