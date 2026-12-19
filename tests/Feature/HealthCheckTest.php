<?php

test('health endpoint returns ok JSON payload', function () {
    $this->get('/health')
        ->assertOk()
        ->assertJsonStructure(['status', 'service', 'timestamp'])
        ->assertJsonPath('status', 'ok');
});

test('ready endpoint verifies database connectivity', function () {
    $this->get('/ready')
        ->assertOk()
        ->assertJsonPath('status', 'ready')
        ->assertJsonPath('checks.database', 'ok');
});
