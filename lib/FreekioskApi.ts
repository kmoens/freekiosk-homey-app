export interface FreeKioskBattery {
  level: number;
  charging: boolean;
  plugged: string;
  temperature: number;
  voltage: number;
  health: string;
  technology: string;
}

export interface FreeKioskScreen {
  on: boolean;
  brightness: number;
  screensaverActive: boolean;
}

export interface FreeKioskAudio {
  volume: number;
}

export interface FreeKioskWebView {
  currentUrl: string;
  canGoBack: boolean;
  loading: boolean;
}

export interface FreeKioskDeviceInfo {
  ip: string;
  hostname: string;
  version: string;
  isDeviceOwner: boolean;
  kioskMode: boolean;
  manufacturer: string;
  model: string;
  androidVersion: string;
  apiLevel: number;
  processor: string;
  deviceName: string;
  product: string;
  uptime: number;
}

export interface FreeKioskWifi {
  ssid: string;
  signalStrength: number;
  signalLevel: number;
  connected: boolean;
  linkSpeed: number;
  frequency: number;
  ipAddress: string;
}

export interface FreeKioskRotation {
  enabled: boolean;
  urls: string[];
  interval: number;
  currentIndex: number;
}

export interface FreeKioskSensors {
  light: number;
  proximity: number;
  accelerometer: {
    x: number;
    y: number;
    z: number;
  };
}

export interface FreeKioskAutoBrightness {
  enabled: boolean;
  min: number;
  max: number;
  currentLightLevel: number;
}

export interface FreeKioskStorage {
  totalMB: number;
  availableMB: number;
  usedMB: number;
  usedPercent: number;
}

export interface FreeKioskMemory {
  totalMB: number;
  availableMB: number;
  usedMB: number;
  usedPercent: number;
  lowMemory: boolean;
}

export interface FreeKioskStatus {
  battery: FreeKioskBattery;
  screen: FreeKioskScreen;
  audio: FreeKioskAudio;
  webview: FreeKioskWebView;
  device: FreeKioskDeviceInfo;
  wifi: FreeKioskWifi;
  rotation: FreeKioskRotation;
  sensors: FreeKioskSensors;
  autoBrightness: FreeKioskAutoBrightness;
  storage: FreeKioskStorage;
  memory: FreeKioskMemory;
}

export interface FreeKioskApiConfig {
  ip: string;
  port: number;
  apiKey?: string;
}

export default class FreeKioskApi {
  private baseUrl!: string;

  private apiKey?: string;

  constructor(config: FreeKioskApiConfig) {
    this.configure(config);
  }

  configure(config: FreeKioskApiConfig): void {
    this.baseUrl = `http://${config.ip}:${config.port}`;
    this.apiKey = config.apiKey || undefined;
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  async getStatus(): Promise<FreeKioskStatus> {
    return this.request<FreeKioskStatus>('GET', '/api/status');
  }

  async setBrightness(value: number): Promise<void> {
    await this.request<void>('POST', '/api/brightness', { value: this.clampPercent(value) });
  }

  async setVolume(value: number): Promise<void> {
    await this.request<void>('POST', '/api/volume', { value: this.clampPercent(value) });
  }

  async setUrl(url: string): Promise<void> {
    await this.request<void>('POST', '/api/url', { url });
  }

  async navigate(url: string): Promise<void> {
    await this.request<void>('POST', '/api/navigate', { url });
  }

  async screenOn(): Promise<void> {
    await this.request<void>('POST', '/api/screen/on');
  }

  async screenOff(): Promise<void> {
    await this.request<void>('POST', '/api/screen/off');
  }

  async activateScreensaver(): Promise<void> {
    await this.request<void>('POST', '/api/screensaver/on');
  }

  async deactivateScreensaver(): Promise<void> {
    await this.request<void>('POST', '/api/screensaver/off');
  }

  async reloadWebView(): Promise<void> {
    await this.request<void>('POST', '/api/reload');
  }

  async wake(): Promise<void> {
    await this.request<void>('POST', '/api/wake');
  }

  async reboot(): Promise<void> {
    await this.request<void>('POST', '/api/reboot');
  }

  async lock(): Promise<void> {
    await this.request<void>('POST', '/api/lock');
  }

  async restartUi(): Promise<void> {
    await this.request<void>('POST', '/api/restart-ui');
  }

  async clearCache(): Promise<void> {
    await this.request<void>('POST', '/api/clearCache');
  }

  async launchApp(packageName: string): Promise<void> {
    await this.request<void>('POST', '/api/app/launch', { package: packageName });
  }

  async speakText(text: string): Promise<void> {
    await this.request<void>('POST', '/api/tts', { text });
  }

  async showToast(text: string): Promise<void> {
    await this.request<void>('POST', '/api/toast', { text });
  }

  async setDisplayMode(mode: string, url?: string, packageName?: string): Promise<void> {
    const payload: Record<string, string> = { mode };
    if (url) payload.url = url;
    if (packageName) payload.package = packageName;
    await this.request<void>('POST', '/api/mode', payload);
  }

  async executeJavaScript(code: string): Promise<void> {
    await this.request<void>('POST', '/api/js', { code });
  }

  async playAudio(url: string, loop = false, volume = 100): Promise<void> {
    await this.request<void>('POST', '/api/audio/play', {
      url,
      loop,
      volume: this.clampPercent(volume),
    });
  }

  async stopAudio(): Promise<void> {
    await this.request<void>('POST', '/api/audio/stop');
  }

  async playBeep(): Promise<void> {
    await this.request<void>('POST', '/api/audio/beep');
  }

  async typeText(text: string): Promise<void> {
    await this.request<void>('POST', '/api/remote/text', { text });
  }

  async sendKey(key: string): Promise<void> {
    await this.request<void>('POST', `/api/remote/keyboard/${encodeURIComponent(key)}`);
  }

  private async request<T>(method: 'GET' | 'POST', path: string, body?: Record<string, unknown>): Promise<T> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    const options: RequestInit = {
      method,
      headers,
    };
    options.signal = AbortSignal.timeout(10000);

    if (this.apiKey) {
      headers['X-API-Key'] = this.apiKey;
      headers['Authorization'] = `Bearer ${this.apiKey}`;
    }

    if (body !== undefined && method === 'POST') {
      headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }

    const response = await fetch(`${this.baseUrl}${path}`, options);
    const responseText = await response.text();

    if (!response.ok) {
      const msg = responseText || `Request failed (${response.status})`;
      throw new Error(`FreeKiosk API error (${response.status}): ${msg}`);
    }

    if (!responseText) {
      return undefined as unknown as T;
    }

    let json: { success?: boolean; data?: T; error?: string };
    try {
      json = JSON.parse(responseText) as { success?: boolean; data?: T; error?: string };
    } catch (error) {
      throw new Error(`FreeKiosk API returned invalid JSON: ${error}`);
    }

    if (json.success === false) {
      throw new Error(json.error || 'FreeKiosk API reported an error');
    }

    return (json.data !== undefined ? json.data : json) as T;
  }

  private clampPercent(value: number): number {
    if (Number.isNaN(value)) {
      return 0;
    }

    return Math.min(100, Math.max(0, Math.round(value)));
  }
}
