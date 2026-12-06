import Homey from 'homey';

type FreeKioskFlowDevice = {
  setBrightness: (value: number) => Promise<void>;
  setVolume: (value: number) => Promise<void>;
  openUrl: (url: string) => Promise<void>;
  launchApp: (packageName: string) => Promise<void>;
  playAudio: (url: string, loop: boolean, volume: number) => Promise<void>;
  activateScreensaver: () => Promise<void>;
  deactivateScreensaver: () => Promise<void>;
  reloadWebView: () => Promise<void>;
  turnOnScreen: () => Promise<void>;
  turnOffScreen: () => Promise<void>;
  wake: () => Promise<void>;
  stopAudio: () => Promise<void>;
  playBeep: () => Promise<void>;
  reboot: () => Promise<void>;
  lock: () => Promise<void>;
  showToast: (text: string) => Promise<void>;
  playTextToSpeech: (text: string) => Promise<void>;
  clearCache: () => Promise<void>;
  getCapabilityValue: (capabilityId: string) => unknown;
};

type FreeKioskFlowArgs = {
  device?: FreeKioskFlowDevice;
  value?: number | string;
  url?: string;
  package?: string;
  loop?: boolean;
  volume?: number;
  text?: string;
};

export default class FreeKioskApp extends Homey.App {
  async onInit() {
    this.log('FreeKiosk app has been initialized');
    this.registerFlowCards();
  }

  private registerFlowCards() {
    const setBrightnessCard = this.homey.flow.getActionCard('set_brightness');
    setBrightnessCard.registerRunListener(async (args: FreeKioskFlowArgs) => {
      const { device, value } = args;
      if (!device || typeof device.setBrightness !== 'function') {
        throw new Error('No FreeKiosk device selected');
      }
      await device.setBrightness(Number(value ?? 0));
      return true;
    });

    const setVolumeCard = this.homey.flow.getActionCard('set_volume');
    setVolumeCard.registerRunListener(async (args: FreeKioskFlowArgs) => {
      const { device, value } = args;
      if (!device || typeof device.setVolume !== 'function') {
        throw new Error('No FreeKiosk device selected');
      }
      await device.setVolume(Number(value ?? 0));
      return true;
    });

    const openUrlCard = this.homey.flow.getActionCard('open_url');
    openUrlCard.registerRunListener(async (args: FreeKioskFlowArgs) => {
      const { device, url } = args;
      if (!device || typeof device.openUrl !== 'function') {
        throw new Error('No FreeKiosk device selected');
      }
      await device.openUrl(String(url ?? ''));
      return true;
    });

    const launchAppCard = this.homey.flow.getActionCard('launch_app');
    launchAppCard.registerRunListener(async (args: FreeKioskFlowArgs) => {
      const { device, package: packageName } = args;
      if (!device) {
        throw new Error('No FreeKiosk device selected');
      }
      await device.launchApp(String(packageName ?? ''));
      return true;
    });

    const playAudioCard = this.homey.flow.getActionCard('play_audio');
    playAudioCard.registerRunListener(async (args: FreeKioskFlowArgs) => {
      const {
        device, url, loop, volume,
      } = args;
      if (!device) {
        throw new Error('No FreeKiosk device selected');
      }
      await device.playAudio(String(url ?? ''), loop === true, Number(volume ?? 100));
      return true;
    });

    const reloadCard = this.homey.flow.getActionCard('reload_webview');
    reloadCard.registerRunListener(async (args: FreeKioskFlowArgs) => {
      const { device } = args;
      if (!device || typeof device.reloadWebView !== 'function') {
        throw new Error('No FreeKiosk device selected');
      }
      await device.reloadWebView();
      return true;
    });

    const screenOnCard = this.homey.flow.getActionCard('screen_on');
    screenOnCard.registerRunListener(async (args: FreeKioskFlowArgs) => {
      const { device } = args;
      if (!device || typeof device.turnOnScreen !== 'function') {
        throw new Error('No FreeKiosk device selected');
      }
      await device.turnOnScreen();
      return true;
    });

    const screenOffCard = this.homey.flow.getActionCard('screen_off');
    screenOffCard.registerRunListener(async (args: FreeKioskFlowArgs) => {
      const { device } = args;
      if (!device || typeof device.turnOffScreen !== 'function') {
        throw new Error('No FreeKiosk device selected');
      }
      await device.turnOffScreen();
      return true;
    });

    const screensaverOnCard = this.homey.flow.getActionCard('screensaver_on');
    screensaverOnCard.registerRunListener(async (args: FreeKioskFlowArgs) => {
      if (!args.device) throw new Error('No FreeKiosk device selected');
      await args.device.activateScreensaver();
      return true;
    });

    const screensaverOffCard = this.homey.flow.getActionCard('screensaver_off');
    screensaverOffCard.registerRunListener(async (args: FreeKioskFlowArgs) => {
      if (!args.device) throw new Error('No FreeKiosk device selected');
      await args.device.deactivateScreensaver();
      return true;
    });

    const wakeCard = this.homey.flow.getActionCard('wake_device');
    wakeCard.registerRunListener(async (args: FreeKioskFlowArgs) => {
      if (!args.device) throw new Error('No FreeKiosk device selected');
      await args.device.wake();
      return true;
    });

    const stopAudioCard = this.homey.flow.getActionCard('stop_audio');
    stopAudioCard.registerRunListener(async (args: FreeKioskFlowArgs) => {
      if (!args.device) throw new Error('No FreeKiosk device selected');
      await args.device.stopAudio();
      return true;
    });

    const beepCard = this.homey.flow.getActionCard('play_beep');
    beepCard.registerRunListener(async (args: FreeKioskFlowArgs) => {
      if (!args.device) throw new Error('No FreeKiosk device selected');
      await args.device.playBeep();
      return true;
    });

    const rebootCard = this.homey.flow.getActionCard('reboot_device');
    rebootCard.registerRunListener(async (args: FreeKioskFlowArgs) => {
      const { device } = args;
      if (!device || typeof device.reboot !== 'function') {
        throw new Error('No FreeKiosk device selected');
      }
      await device.reboot();
      return true;
    });

    const lockCard = this.homey.flow.getActionCard('lock_device');
    lockCard.registerRunListener(async (args: FreeKioskFlowArgs) => {
      const { device } = args;
      if (!device || typeof device.lock !== 'function') {
        throw new Error('No FreeKiosk device selected');
      }
      await device.lock();
      return true;
    });

    const toastCard = this.homey.flow.getActionCard('show_toast');
    toastCard.registerRunListener(async (args: FreeKioskFlowArgs) => {
      const { device, text } = args;
      if (!device || typeof device.showToast !== 'function') {
        throw new Error('No FreeKiosk device selected');
      }
      await device.showToast(String(text ?? ''));
      return true;
    });

    const ttsCard = this.homey.flow.getActionCard('speak_text');
    ttsCard.registerRunListener(async (args: FreeKioskFlowArgs) => {
      const { device, text } = args;
      if (!device || typeof device.playTextToSpeech !== 'function') {
        throw new Error('No FreeKiosk device selected');
      }
      await device.playTextToSpeech(String(text ?? ''));
      return true;
    });

    const clearCacheCard = this.homey.flow.getActionCard('clear_cache');
    clearCacheCard.registerRunListener(async (args: FreeKioskFlowArgs) => {
      const { device } = args;
      if (!device || typeof device.clearCache !== 'function') {
        throw new Error('No FreeKiosk device selected');
      }
      await device.clearCache();
      return true;
    });

    const conditionScreenOn = this.homey.flow.getConditionCard('screen_is_on');
    conditionScreenOn.registerRunListener(async (args: FreeKioskFlowArgs) => {
      const { device } = args;
      return !!device && device.getCapabilityValue('onoff') === true;
    });

    const conditionBatteryLow = this.homey.flow.getConditionCard('battery_below');
    conditionBatteryLow.registerRunListener(async (args: FreeKioskFlowArgs) => {
      const { device, value } = args;
      if (!device) return false;
      return Number(device.getCapabilityValue('measure_battery') ?? 0) < Number(value ?? 0);
    });
  }
}
