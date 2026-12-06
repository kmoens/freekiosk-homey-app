import Homey from 'homey';
import { randomUUID } from 'node:crypto';
/* eslint-disable import/extensions, import/no-unresolved, node/no-missing-import */
import FreeKioskApi from '../../lib/FreekioskApi.js';

export default class FreeKioskDriver extends Homey.Driver {
  async onInit() {
    this.log('FreeKiosk driver initialized');
  }

  async onPair(session: Homey.Driver.PairSession): Promise<void> {
    session.setHandler('validate_config', async (input: {
      ip: string;
      port: number;
      apiKey?: string;
      refreshRate: number;
      cameraStreamUrl?: string;
    }) => {
      const ip = input.ip.trim();
      const port = Number(input.port);
      const refreshRate = Number(input.refreshRate);
      const cameraStreamUrl = input.cameraStreamUrl?.trim() || '';

      if (!ip) {
        throw new Error('IP address is required');
      }
      if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('Port must be a number between 1 and 65535');
      }
      if (!Number.isInteger(refreshRate) || refreshRate < 5 || refreshRate > 3600) {
        throw new Error('Refresh rate must be between 5 and 3600 seconds');
      }
      if (cameraStreamUrl && !/^https?:\/\/[^/?#\s]+(?:[/?#][^\s]*)?$/i.test(cameraStreamUrl)) {
        throw new Error('Camera stream URL must be an absolute HTTP or HTTPS URL');
      }

      const apiKey = input.apiKey?.trim() || '';
      const api = new FreeKioskApi({ ip, port, apiKey });
      const status = await api.getStatus();

      return {
        name: status.device?.deviceName || status.device?.hostname || 'FreeKiosk Device',
        settings: {
          ip,
          port,
          apiKey,
          refreshRate,
          cameraStreamUrl,
        },
        data: {
          id: randomUUID(),
        },
      };
    });
  }
}
