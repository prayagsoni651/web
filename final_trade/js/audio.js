class AudioController {
    constructor() {
        this.enabled = true;
        this.sounds = {
            click: new Audio('https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3'),
            tick: new Audio('https://assets.mixkit.co/active_storage/sfx/2578/2578-preview.mp3'),
            win: new Audio('https://assets.mixkit.co/active_storage/sfx/2000/2000-preview.mp3'),
            lose: new Audio('https://assets.mixkit.co/active_storage/sfx/2003/2003-preview.mp3')
        };

        // Preload
        Object.values(this.sounds).forEach(s => s.load());
    }

    toggle() {
        this.enabled = !this.enabled;
        return this.enabled;
    }

    play(name) {
        if (!this.enabled) return;
        if (this.sounds[name]) {
            this.sounds[name].currentTime = 0;
            this.sounds[name].play().catch(e => console.log('Audio play failed', e));
        }
    }
}

window.audioController = new AudioController();
