/* eslint-disable import/extensions, import/no-unresolved, node/no-missing-import */
import Homey from 'homey';
import FreeKioskApi, { FreeKioskStatus } from '../../lib/FreekioskApi.js';

type HomeyVideoOther = {
  registerVideoUrlListener: (
    listener: () => Promise<{ url: string }>,
  ) => void;
};

type HomeyVideosManager = {
  createVideoOther: () => Promise<HomeyVideoOther>;
};

type HomeyInstance = Homey.Device['homey'];

type HomeyWithVideos = HomeyInstance & {
  videos?: HomeyVideosManager;
  hasFeature?: (feature: string) => boolean;
};

type FreeKioskConfig = {
  ip: string;
  port: number;
  apiKey: string;
  refreshRate: number;
  cameraStreamUrl: string;
};

export default class FreeKioskDevice extends Homey.Device {
  private pollTimer?: NodeJS.Timeout;

  private readonly api = new FreeKioskApi({
    ip: '',
    port: 8080,
  });

  async onInit() {
    this.log('FreeKiosk device initialized');
    await this.migrateLegacyConfig();
    await this.migrateCapabilities();
    this.updateApiConfig();
    this.registerCapabilityListeners();
    this.startPolling();
    await this.startCameraVideo();
    try {
      await this.refreshStatus();
    } catch (error) {
      this.log(`Initial FreeKiosk status request failed: ${error}`);
    }
  }

  private async migrateCapabilities(): Promise<void> {
    const requiredCapabilities = [
      'onoff',
      'dim',
      'measure_battery',
      'measure_luminance',
      'volume_set',
      'battery_charging',
      'screensaver_active',
      'current_url',
      'auto_brightness',
      'reload_webview_button',
      'wake_button',
      'stop_audio_button',
      'beep_button',
      'clear_cache_button',
    ];

    for (const capability of requiredCapabilities) {
      if (!this.hasCapability(capability)) {
        await this.addCapability(capability);
      }
    }

    for (const obsoleteCapability of ['measure_temperature', 'measure_wifi_signal']) {
      if (this.hasCapability(obsoleteCapability)) {
        await this.removeCapability(obsoleteCapability);
      }
    }

    if (this.getClass() !== 'camera') {
      await this.setClass('camera');
    }
  }

  onDeleted(): void {
    if (this.pollTimer) {
      this.homey.clearInterval(this.pollTimer);
      this.pollTimer = undefined;
    }
  }

  private getConfig(): FreeKioskConfig {
    const settings = this.getSettings();
    return {
      ip: String(settings.ip || this.getStoreValue('ip') || ''),
      port: Number(settings.port || this.getStoreValue('port') || 8080),
      apiKey: String(settings.apiKey || this.getStoreValue('apiKey') || ''),
      refreshRate: Number(settings.refreshRate || this.getStoreValue('refreshRate') || 60),
      cameraStreamUrl: String(settings.cameraStreamUrl || '').trim(),
    };
  }

  private async migrateLegacyConfig(): Promise<void> {
    const settings = this.getSettings();
    const legacyConfig = {
      ip: this.getStoreValue('ip'),
      port: this.getStoreValue('port'),
      apiKey: this.getStoreValue('apiKey'),
      refreshRate: this.getStoreValue('refreshRate'),
    };
    const migratedSettings: Record<string, string | number> = {};

    for (const key of Object.keys(legacyConfig) as Array<keyof typeof legacyConfig>) {
      const value = legacyConfig[key];
      if (!settings[key] && (typeof value === 'string' || typeof value === 'number')) {
        migratedSettings[key] = value;
      }
    }

    if (Object.keys(migratedSettings).length > 0) {
      this.log('Migrating legacy FreeKiosk connection settings');
      await this.setSettings(migratedSettings);
    }
  }

  private updateApiConfig() {
    const { ip, port, apiKey } = this.getConfig();

    this.api.configure({
      ip,
      port,
      apiKey: apiKey || undefined,
    });
  }

  private registerCapabilityListeners() {
    this.registerCapabilityListener('onoff', async (value: boolean) => {
      if (value) {
        await this.api.screenOn();
      } else {
        await this.api.screenOff();
      }
      await this.refreshStatus();
    });

    this.registerCapabilityListener('dim', async (value: number) => {
      const brightness = Math.round((Number(value) || 0) * 100);
      await this.api.setBrightness(brightness);
      await this.refreshStatus();
    });

    this.registerCapabilityListener('volume_set', async (value: number) => {
      const volume = Math.round((Number(value) || 0) * 100);
      await this.api.setVolume(volume);
      await this.refreshStatus();
    });

    this.registerCapabilityListener('screensaver_active', async (value: boolean) => {
      if (value) {
        await this.api.activateScreensaver();
      } else {
        await this.api.deactivateScreensaver();
      }
      await this.refreshStatus();
    });

    this.registerCapabilityListener('reload_webview_button', async () => {
      await this.reloadWebView();
    });
    this.registerCapabilityListener('wake_button', async () => {
      await this.wake();
    });
    this.registerCapabilityListener('stop_audio_button', async () => {
      await this.stopAudio();
    });
    this.registerCapabilityListener('beep_button', async () => {
      await this.playBeep();
    });
    this.registerCapabilityListener('clear_cache_button', async () => {
      await this.clearCache();
    });
  }

  private async startCameraVideo(): Promise<void> {
    try {
      const homey = this.homey as HomeyWithVideos;
      const { videos } = homey;
      if (typeof homey.hasFeature === 'function' && !homey.hasFeature('camera-streaming')) {
        this.log('Camera video unavailable: this Homey does not support camera-streaming');
        return;
      }
      if (!videos || typeof videos.createVideoOther !== 'function') {
        this.log(`Camera video unavailable: Homey ${homey.version} does not expose ManagerVideos`);
        return;
      }

      const video = await videos.createVideoOther();
      video.registerVideoUrlListener(async () => {
        this.log('Homey requested the front camera stream URL');
        return {
          url: this.getConfig().cameraStreamUrl || `${this.api.getBaseUrl()}/api/camera/stream`,
        };
      });
      const cameraDevice = this as this & {
        setCameraVideo: (id: string, title: string, stream: HomeyVideoOther) => Promise<unknown>;
      };
      await cameraDevice.setCameraVideo('front', 'Front camera', video);
      this.log(`Native Homey front camera video registered on Homey ${homey.version}`);
    } catch (error) {
      this.log(`Unable to register native front camera video: ${error}`);
    }
  }

  private startPolling() {
    if (this.pollTimer) {
      this.homey.clearInterval(this.pollTimer);
    }

    const { refreshRate } = this.getConfig();
    const intervalMs = Math.max(5000, Number(refreshRate) * 1000);

    this.pollTimer = this.homey.setInterval(async () => {
      try {
        await this.refreshStatus();
      } catch (error) {
        this.log(`Polling failed: ${error}`);
        await this.setUnavailable('Unable to reach FreeKiosk device');
      }
    }, intervalMs);
  }

  // @ts-expect-error Homey's publish validator requires a boolean; installed SDK types only allow string or void.
  async onSettings({ newSettings, changedKeys }: {
    oldSettings: Record<string, string | number | boolean | null | undefined>;
    newSettings: Record<string, string | number | boolean | null | undefined>;
    changedKeys: string[];
  }): Promise<boolean> {
    const ip = String(newSettings.ip || '').trim();
    const port = Number(newSettings.port);
    const refreshRate = Number(newSettings.refreshRate);
    const cameraStreamUrl = String(newSettings.cameraStreamUrl || '').trim();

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

    this.log(`FreeKiosk settings changed: ${changedKeys.join(', ')}`);
    this.updateApiConfig();
    this.startPolling();
    try {
      await this.refreshStatus();
    } catch (error) {
      this.log(`Unable to refresh after settings change: ${error}`);
    }
    return true;
  }

  async refreshStatus() {
    const { ip } = this.getConfig();
    if (!ip) {
      await this.setUnavailable('IP address is required');
      return;
    }

    try {
      this.updateApiConfig();
      const status = await this.api.getStatus();
      await this.applyStatus(status);
      await this.setAvailable();
      this.log(`Status refreshed from ${ip}; battery=${status.battery?.level}, screen=${status.screen?.on}`);
    } catch (error) {
      this.log(`FreeKiosk refresh failed: ${error}`);
      await this.setUnavailable(`Unable to fetch status from ${ip}`);
      throw error;
    }
  }

  async setBrightness(value: number): Promise<void> {
    await this.api.setBrightness(value);
    await this.refreshStatus();
  }

  async setVolume(value: number): Promise<void> {
    await this.api.setVolume(value);
    await this.refreshStatus();
  }

  async openUrl(url: string): Promise<void> {
    await this.api.navigate(url);
    await this.refreshStatus();
  }

  async playAudio(url: string, loop: boolean, volume: number): Promise<void> {
    await this.api.playAudio(url, loop, volume);
  }

  async activateScreensaver(): Promise<void> {
    await this.api.activateScreensaver();
    await this.refreshStatus();
  }

  async deactivateScreensaver(): Promise<void> {
    await this.api.deactivateScreensaver();
    await this.refreshStatus();
  }

  async turnOnScreen(): Promise<void> {
    await this.api.screenOn();
    await this.refreshStatus();
  }

  async turnOffScreen(): Promise<void> {
    await this.api.screenOff();
    await this.refreshStatus();
  }

  async reloadWebView(): Promise<void> {
    await this.api.reloadWebView();
    await this.refreshStatus();
  }

  async wake(): Promise<void> {
    await this.api.wake();
    await this.refreshStatus();
  }

  async stopAudio(): Promise<void> {
    await this.api.stopAudio();
  }

  async playBeep(): Promise<void> {
    await this.api.playBeep();
  }

  async reboot(): Promise<void> {
    await this.api.reboot();
  }

  async lock(): Promise<void> {
    await this.api.lock();
  }

  async clearCache(): Promise<void> {
    await this.api.clearCache();
  }

  async playTextToSpeech(text: string): Promise<void> {
    await this.api.speakText(text);
  }

  async showToast(text: string): Promise<void> {
    await this.api.showToast(text);
  }

  async launchApp(packageName: string): Promise<void> {
    await this.api.launchApp(packageName);
  }

  private async applyStatus(status: FreeKioskStatus): Promise<void> {
    const battery = Number(status.battery?.level ?? 0);
    const brightness = Number(status.screen?.brightness ?? 0);
    const screenOn = Boolean(status.screen?.on ?? false);
    const volume = Number(status.audio?.volume ?? 0);
    const ambientLight = Number(status.sensors?.light ?? 0);
    const charging = Boolean(status.battery?.charging ?? false);
    const screensaverActive = Boolean(status.screen?.screensaverActive ?? false);
    const currentUrl = String(status.webview?.currentUrl ?? '');
    const autoBrightnessEnabled = Boolean(status.autoBrightness?.enabled ?? false);

    await Promise.all([
      this.setCapabilityValue('onoff', screenOn),
      this.setCapabilityValue('dim', Math.max(0, Math.min(1, brightness / 100))),
      this.setCapabilityValue('measure_battery', battery),
      this.setCapabilityValue('measure_luminance', ambientLight),
      this.setCapabilityValue('volume_set', Math.max(0, Math.min(1, volume / 100))),
      this.setCapabilityValue('battery_charging', charging),
      this.setCapabilityValue('screensaver_active', screensaverActive),
      this.setCapabilityValue('current_url', currentUrl),
      this.setCapabilityValue('auto_brightness', autoBrightnessEnabled),
    ]);
  }
}
