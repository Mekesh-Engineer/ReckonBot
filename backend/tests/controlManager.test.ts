import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { ControlManagerService } from '../app/services/controlManager.service.js';
import {
  ValidationError,
  ControlArbitrationError,
} from '../app/utils/exceptions.js';

describe('Authoritative ControlManagerService Tests', () => {
  let manager: ControlManagerService;

  beforeEach(() => {
    manager = new ControlManagerService();
  });

  it('1. Initializes in default MANUAL control mode with BLUETOOTH_CONTROLLER active', () => {
    const status = manager.getStatus();
    assert.equal(status.mode, 'MANUAL');
    assert.equal(status.activeController, 'BLUETOOTH_CONTROLLER');
    assert.equal(status.isEmergencyStopped, false);
  });

  it('2. Switches to AUTOMATIC mode and sets AI_AUTOPILOT as active controller', async () => {
    const status = await manager.activateAutomatic('Engaging AI perception');
    assert.equal(status.mode, 'AUTOMATIC');
    assert.equal(status.activeController, 'AI_AUTOPILOT');
  });

  it('3. Switches to MANUAL mode and sets BLUETOOTH_CONTROLLER as active controller', async () => {
    await manager.activateAutomatic();
    const status = await manager.activateManual('Engaging manual Bluetooth control');
    assert.equal(status.mode, 'MANUAL');
    assert.equal(status.activeController, 'BLUETOOTH_CONTROLLER');
  });

  it('4. Allows Bluetooth commands when in MANUAL mode', async () => {
    await manager.activateManual();
    const result = await manager.handleCommand({
      source: 'BLUETOOTH',
      cmd: 'FORWARD',
      pwm: 200,
    });
    assert.equal(result.status, 'dispatched');
    assert.equal(result.cmd, 'FORWARD');
    assert.equal(result.pwm, 200);

    const status = manager.getStatus();
    assert.equal(status.lastCommand?.cmd, 'FORWARD');
    assert.equal(status.lastCommand?.source, 'BLUETOOTH');
  });

  it('5. Rejects AI movement commands when in MANUAL mode (Arbitration Lock)', async () => {
    await manager.activateManual();
    await assert.rejects(
      async () => {
        await manager.handleCommand({
          source: 'AI',
          cmd: 'FORWARD',
          pwm: 180,
        });
      },
      (err: Error) => {
        assert.ok(err instanceof ControlArbitrationError);
        assert.match(err.message, /MANUAL \(Bluetooth\) Mode/);
        return true;
      }
    );
  });

  it('6. Allows AI commands when in AUTOMATIC mode', async () => {
    await manager.activateAutomatic();
    const result = await manager.handleCommand({
      source: 'AI',
      cmd: 'FORWARD',
      pwm: 150,
    });
    assert.equal(result.status, 'dispatched');
    assert.equal(result.cmd, 'FORWARD');
    assert.equal(result.pwm, 150);

    const status = manager.getStatus();
    assert.equal(status.lastCommand?.cmd, 'FORWARD');
    assert.equal(status.lastCommand?.source, 'AI');
  });

  it('7. Rejects Bluetooth movement commands when in AUTOMATIC mode (Arbitration Lock)', async () => {
    await manager.activateAutomatic();
    await assert.rejects(
      async () => {
        await manager.handleCommand({
          source: 'BLUETOOTH',
          cmd: 'LEFT',
          pwm: 200,
        });
      },
      (err: Error) => {
        assert.ok(err instanceof ControlArbitrationError);
        assert.match(err.message, /AUTOMATIC \(AI\) Mode/);
        return true;
      }
    );
  });

  it('8. Permits Emergency STOP from ANY source in ANY mode (Privileged E-STOP)', async () => {
    // Test STOP in Automatic mode from Bluetooth
    await manager.activateAutomatic();
    const res1 = await manager.handleCommand({
      source: 'BLUETOOTH',
      cmd: 'STOP',
    });
    assert.equal(res1.status, 'dispatched');
    assert.equal(res1.cmd, 'STOP');
    assert.equal(manager.getStatus().isEmergencyStopped, true);

    // Test STOP in Manual mode from AI
    await manager.activateManual();
    const res2 = await manager.handleCommand({
      source: 'AI',
      cmd: 'STOP',
    });
    assert.equal(res2.status, 'dispatched');
    assert.equal(res2.cmd, 'STOP');
    assert.equal(manager.getStatus().isEmergencyStopped, true);
  });

  it('9. Parses and maps single-character Giristudio SPP commands properly', async () => {
    await manager.activateManual();

    // 'F' -> 'FORWARD'
    const r1 = await manager.handleCommand({ source: 'BLUETOOTH', cmd: 'F', pwm: 220 });
    assert.equal(r1.cmd, 'FORWARD');

    // 'B' -> 'BACKWARD'
    const r2 = await manager.handleCommand({ source: 'BLUETOOTH', cmd: 'B' });
    assert.equal(r2.cmd, 'BACKWARD');

    // 'L' -> 'LEFT'
    const r3 = await manager.handleCommand({ source: 'BLUETOOTH', cmd: 'L' });
    assert.equal(r3.cmd, 'LEFT');

    // 'G' -> 'FORWARD_LEFT'
    const r4 = await manager.handleCommand({ source: 'BLUETOOTH', cmd: 'G' });
    assert.equal(r4.cmd, 'FORWARD_LEFT');

    // 'S' -> 'STOP'
    const r5 = await manager.handleCommand({ source: 'BLUETOOTH', cmd: 'S' });
    assert.equal(r5.cmd, 'STOP');
  });

  it('10. Validates PWM range and rejects invalid values', async () => {
    await manager.activateManual();

    await assert.rejects(
      async () => {
        await manager.handleCommand({
          source: 'BLUETOOTH',
          cmd: 'FORWARD',
          pwm: 350, // Out of bounds > 255
        });
      },
      (err: Error) => {
        assert.ok(err instanceof ValidationError);
        assert.match(err.message, /PWM value/);
        return true;
      }
    );

    await assert.rejects(
      async () => {
        await manager.handleCommand({
          source: 'BLUETOOTH',
          cmd: 'FORWARD',
          pwm: -10, // Out of bounds < 0
        });
      },
      (err: Error) => {
        assert.ok(err instanceof ValidationError);
        assert.match(err.message, /PWM value/);
        return true;
      }
    );
  });

  it('11. Rejects unknown / unsupported command verbs', async () => {
    await manager.activateManual();

    await assert.rejects(
      async () => {
        await manager.handleCommand({
          source: 'BLUETOOTH',
          cmd: 'FLY_UP',
        });
      },
      (err: Error) => {
        assert.ok(err instanceof ValidationError);
        assert.match(err.message, /Unknown control command/);
        return true;
      }
    );
  });

  it('13. Rejects HORN_TRIGGER in AUTOMATIC mode or from AI (Bluetooth Manual Mode exclusivity)', async () => {
    // In AUTOMATIC mode -> reject horn
    await manager.activateAutomatic();
    await assert.rejects(
      async () => {
        await manager.handleCommand({
          source: 'BLUETOOTH',
          cmd: 'HORN_TRIGGER',
        });
      },
      (err: Error) => {
        assert.ok(err instanceof ControlArbitrationError);
        return true;
      }
    );

    // In MANUAL mode from AI -> reject horn
    await manager.activateManual();
    await assert.rejects(
      async () => {
        await manager.handleCommand({
          source: 'AI',
          cmd: 'HORN_TRIGGER',
        });
      },
      (err: Error) => {
        assert.ok(err instanceof ControlArbitrationError);
        return true;
      }
    );
  });
});


