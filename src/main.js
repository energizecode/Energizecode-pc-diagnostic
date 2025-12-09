/* ===================================
   System Diagnostic Tool - main.js
   =================================== */

// --- 🖥️ System Info ---
function getSystemInfo() {
  const sys = document.getElementById('sysResult');
  
  // Basic system info
  const ua = navigator.userAgent;
  const platform = navigator.platform;
  const cores = navigator.hardwareConcurrency || "Unknown";
  const memory = navigator.deviceMemory || "Unknown";

  // Check storage space
  async function checkStorage() {
    const storageDiv = document.getElementById('storageInfo');
    
    // Function to format bytes to human readable size
    function formatBytes(bytes) {
      if (bytes === 0 || !bytes) return '0 GB';
      const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
      const i = Math.floor(Math.log(bytes) / Math.log(1024));
      return `${Math.round(bytes / Math.pow(1024, i) * 10) / 10} ${sizes[i]}`;
    }

    try {
      // Try the standard Storage API first
      if ('storage' in navigator && 'estimate' in navigator.storage) {
        try {
          const estimate = await Promise.race([
            navigator.storage.estimate(),
            new Promise((_, reject) => setTimeout(() => reject('timeout'), 1000))
          ]);
          
          if (estimate && estimate.quota) {
            const used = estimate.usage || 0;
            const quota = estimate.quota;
            storageDiv.innerHTML = `
              Available: ${formatBytes(quota)}<br>
              Used: ${formatBytes(used)}
            `;
            return;
          }
        } catch (e) {
          console.log('Storage estimate failed, trying alternative:', e);
        }
      }

      // Fallback to Chrome's requestFileSystem
      if (window.webkitRequestFileSystem) {
        try {
          const quota = await new Promise((resolve) => {
            navigator.webkitTemporaryStorage.queryUsageAndQuota(
              (used, available) => resolve({ used, available })
            );
          });
          
          if (quota.available) {
            storageDiv.innerHTML = `
              Available: ${formatBytes(quota.available)}<br>
              Used: ${formatBytes(quota.used)}
            `;
            return;
          }
        } catch (e) {
          console.log('WebKit storage check failed:', e);
        }
      }

      // Last resort - check if disk space API is available
      if ('storage' in navigator && 'estimate' in navigator.storage) {
        const { quota = 0, usage = 0 } = await navigator.storage.estimate();
        if (quota > 0) {
          storageDiv.innerHTML = `Available: ${formatBytes(quota)}<br>Used: ${formatBytes(usage)}`;
          return;
        }
      }

      // If all methods fail
      storageDiv.innerHTML = 'Storage: Limited access to info';
      
    } catch (e) {
      console.warn('Error getting storage info:', e);
      storageDiv.innerHTML = 'Storage: Limited access to info';
    }
  }

  // Call storage check immediately
  checkStorage().catch(err => {
    console.warn('Storage check failed:', err);
    document.getElementById('storageInfo').innerHTML = 'Storage: Limited access to info';
  });
  
  // Browser details
  const browserInfo = (function() {
    const ua = navigator.userAgent;
    let browser = "Unknown";
    let version = "Unknown";
    
    if (ua.includes("Chrome")) {
      browser = "Chrome";
      version = ua.match(/Chrome\/(\d+)/)[1];
    } else if (ua.includes("Firefox")) {
      browser = "Firefox";
      version = ua.match(/Firefox\/(\d+)/)[1];
    } else if (ua.includes("Safari") && !ua.includes("Chrome")) {
      browser = "Safari";
      version = ua.match(/Version\/(\d+)/)[1];
    } else if (ua.includes("Edge")) {
      browser = "Edge";
      version = ua.match(/Edge\/(\d+)/)[1];
    }
    
    return `${browser} ${version}`;
  })();

  // Screen information
  const screenInfo = {
    resolution: `${screen.width}x${screen.height}`,
    colorDepth: `${screen.colorDepth}-bit`,
    pixelRatio: window.devicePixelRatio,
    orientation: screen.orientation ? screen.orientation.type : 'Unknown'
  };

  // Connection information
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const networkInfo = connection ? {
    type: connection.effectiveType || 'Unknown',
    downlink: connection.downlink ? `${connection.downlink} Mbps` : 'Unknown',
    rtt: connection.rtt ? `${connection.rtt} ms` : 'Unknown'
  } : { type: 'Unknown', downlink: 'Unknown', rtt: 'Unknown' };

  // Language and timezone
  const languageInfo = {
    language: navigator.language,
    languages: navigator.languages ? navigator.languages.join(', ') : 'Unknown',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
  };

  // WebGL information for GPU details
  let gpuInfo = "Unknown";
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (gl) {
      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      if (debugInfo) {
        gpuInfo = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
      }
    }
  } catch (e) {
    console.warn('Could not get GPU info:', e);
  }

  sys.innerHTML = `
    <ul style="list-style: none; padding-left: 0;">
      <li>💻 <b>System</b>
        <ul>
          <li><b>Platform:</b> ${platform}</li>
          <li><b>CPU Threads:</b> ${cores}</li>
          <li><b>RAM (approx):</b> ${memory} GB</li>
          <li><b>Storage:</b> <span id="storageInfo">Checking...</span></li>
          <li><b>GPU:</b> ${gpuInfo}</li>
        </ul>
      </li>
      <li>🌐 <b>Browser</b>
        <ul>
          <li><b>Browser:</b> ${browserInfo}</li>
          <li><b>User Agent:</b> ${ua}</li>
        </ul>
      </li>
      <li>🖥️ <b>Display</b>
        <ul>
          <li><b>Resolution:</b> ${screenInfo.resolution}</li>
          <li><b>Color Depth:</b> ${screenInfo.colorDepth}</li>
          <li><b>Pixel Ratio:</b> ${screenInfo.pixelRatio}</li>
          <li><b>Orientation:</b> ${screenInfo.orientation}</li>
        </ul>
      </li>
      <li>📡 <b>Network</b>
        <ul>
          <li><b>Connection Type:</b> ${networkInfo.type}</li>
          <li><b>Download Speed:</b> ${networkInfo.downlink}</li>
          <li><b>Latency (RTT):</b> ${networkInfo.rtt}</li>
        </ul>
      </li>
      <li>🌍 <b>Localization</b>
        <ul>
          <li><b>Language:</b> ${languageInfo.language}</li>
          <li><b>Supported Languages:</b> ${languageInfo.languages}</li>
          <li><b>Timezone:</b> ${languageInfo.timezone}</li>
        </ul>
      </li>
    </ul>
  `;

  _createCloseButton(sys, async () => { sys.textContent = ''; });
}

// --- Shared state & helper for Close buttons ---
let _currentStream = null; // camera stream
let _currentAudio = null; // audio element
let _usbDevice = null; // connected usb device
let _keydownHandler = null; // reference to keyboard handler so it can be removed

function _createCloseButton(targetElement, onClose, label = 'Close') {
  // Avoid creating multiple close buttons for same target
  if (!targetElement) return null;
  let existing = targetElement.querySelector && targetElement.querySelector('.test-close-btn');
  if (existing) return existing;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'test-close-btn';
  btn.textContent = label;
  btn.style.marginLeft = '8px';
  btn.addEventListener('click', async () => {
    try {
      await onClose();
    } catch (err) {
      console.warn('Error during close:', err);
    }
    // Remove the button after closing
    if (btn && btn.parentNode) btn.parentNode.removeChild(btn);
  });

  // Append the button to the targetElement (if it's a container). If target is an input/video, append after it.
  if (targetElement.appendChild) {
    try { targetElement.appendChild(btn); } catch (e) { /* ignore */ }
  } else if (targetElement.parentNode) {
    targetElement.parentNode.insertBefore(btn, targetElement.nextSibling);
  }

  return btn;
}

// --- 📸 Camera Test ---
async function testCamera() {
  const video = document.getElementById('cameraStream');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    _currentStream = stream;
    video.srcObject = stream;
  } catch (err) {
    alert("Camera not accessible: " + err.message);
  }
}

// Stop camera function
function stopCamera() {
  const video = document.getElementById('cameraStream');
  try {
    if (_currentStream) {
      _currentStream.getTracks().forEach(t => t.stop());
      _currentStream = null;
    }
    video.srcObject = null;
  } catch (err) {
    console.warn('Error stopping camera stream', err);
  }
}

// --- 🔊 Audio Test ---
function playSound() {
  // Play a local test beep sound (offline mode)
  // If an existing audio is playing, stop it first
  if (_currentAudio) {
    try { _currentAudio.pause(); _currentAudio.src = ''; } catch(e){}
    _currentAudio = null;
  }

  const beep = new Audio("src/audio/test-sound.mp3");
  _currentAudio = beep;
  beep.play().catch(err => {
    alert("Unable to play sound: " + err.message);
  });

  // Attach a close button near the audio element to stop playback
  const container = document.getElementById('audioContainer') || document.body;
  _createCloseButton(container, async () => {
    try {
      if (_currentAudio) {
        _currentAudio.pause();
        _currentAudio.currentTime = 0;
        _currentAudio.src = '';
        _currentAudio = null;
      }
    } catch (err) {
      console.warn('Error stopping audio', err);
    }
  });
}

// --- 🎤 Microphone Test ---
let _micStream = null;
let _audioContext = null;
let _micAnalyzer = null;
let _micVolume = null;

async function testMicrophone() {
  const micDiv = document.getElementById('microphoneResult');
  const volumeMeter = document.getElementById('micVolume');
  
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      micDiv.textContent = "Microphone API not supported in this browser.";
      return;
    }

    // Request microphone access
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    _micStream = stream;

    // Set up audio analysis
    _audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const source = _audioContext.createMediaStreamSource(stream);
    _micAnalyzer = _audioContext.createAnalyser();
    _micAnalyzer.fftSize = 256;
    source.connect(_micAnalyzer);

    // Create volume meter
    const dataArray = new Uint8Array(_micAnalyzer.frequencyBinCount);
    micDiv.innerHTML = `
      <div>✅ Microphone connected</div>
      <div class="volume-meter">
        <div class="volume-bar" id="micVolume"></div>
      </div>
      <div id="micLevel">Volume: 0%</div>
    `;

    // Update volume meter
    function updateVolume() {
      if (!_micAnalyzer) return;
      _micAnalyzer.getByteFrequencyData(dataArray);
      const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
      const volume = Math.min(100, Math.round((average / 128) * 100));
      
      const volumeBar = document.getElementById('micVolume');
      const volumeText = document.getElementById('micLevel');
      if (volumeBar && volumeText) {
        volumeBar.style.width = volume + '%';
        volumeBar.style.backgroundColor = volume > 75 ? '#ff4444' : 
                                        volume > 50 ? '#ffbb33' : 
                                        '#00C851';
        volumeText.textContent = `Volume: ${volume}%`;
      }
      
      _micVolume = requestAnimationFrame(updateVolume);
    }
    updateVolume();

    // Add close button
    _createCloseButton(micDiv, async () => {
      try {
        if (_micVolume) cancelAnimationFrame(_micVolume);
        if (_micStream) _micStream.getTracks().forEach(track => track.stop());
        if (_audioContext) _audioContext.close();
        _micStream = null;
        _audioContext = null;
        _micAnalyzer = null;
        _micVolume = null;
        micDiv.textContent = '';
      } catch (err) {
        console.warn('Error closing microphone:', err);
      }
    });

  } catch (err) {
    micDiv.textContent = "Microphone access failed: " + err.message;
  }
}

// --- 🔋 Battery Info ---
async function checkBattery() {
  const batteryDiv = document.getElementById('batteryInfo');
  if (!navigator.getBattery) {
    batteryDiv.textContent = "Battery API not supported on this browser.";
    return;
  }
  const battery = await navigator.getBattery();
  const level = Math.round(battery.level * 100);
  const charging = battery.charging ? "Yes" : "No";
  batteryDiv.innerHTML = `
    🔋 Battery Level: ${level}% <br>
    ⚡ Charging: ${charging}
  `;

  _createCloseButton(batteryDiv, async () => {
    batteryDiv.textContent = '';
  });
}

// --- 🌐 Network Test ---
function checkNetwork() {
  const netDiv = document.getElementById('networkInfo');
  const status = navigator.onLine ? "Online ✅" : "Offline ❌";
  const type = navigator.connection ? navigator.connection.effectiveType : "Unknown";

  netDiv.innerHTML = `
    🌐 Status: ${status}<br>
    📶 Connection Type: ${type}
  `;

  _createCloseButton(netDiv, async () => {
    netDiv.textContent = '';
  });
}

// --- 📶 WiFi Test ---
async function testWiFi() {
  const wifiDiv = document.getElementById('wifiResult');
  try {
    // Get network information using Network Information API
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    
    // Check if device supports WiFi scanning (only available in secure contexts)
    const hasWifiManager = 'wifi' in navigator;
    
    let wifiInfo = {
      connected: navigator.onLine,
      type: connection ? connection.type : 'Unknown',
      strength: connection ? (connection.signalStrength || 'Unknown') : 'Unknown',
      frequency: connection ? (connection.downlinkMax ? connection.downlinkMax + ' Mbps' : 'Unknown') : 'Unknown'
    };

    wifiDiv.innerHTML = `
      📡 WiFi Status: ${wifiInfo.connected ? '✅ Connected' : '❌ Disconnected'}<br>
      📶 Signal Strength: ${wifiInfo.strength}<br>
      🔌 Connection Type: ${wifiInfo.type}<br>
      ⚡ Max Speed: ${wifiInfo.frequency}<br>
      ${hasWifiManager ? '(WiFi scanning available)' : '(WiFi scanning not available)'}
    `;
  } catch (err) {
    wifiDiv.textContent = "WiFi information not available: " + err.message;
  }

  _createCloseButton(wifiDiv, async () => {
    wifiDiv.textContent = '';
  });
}

// --- 🔷 Bluetooth Test ---
async function testBluetooth() {
  const btDiv = document.getElementById('bluetoothResult');
  
  try {
    if (!navigator.bluetooth) {
      btDiv.textContent = "Bluetooth API not supported in this browser.";
      return;
    }

    btDiv.textContent = "Requesting Bluetooth access...";
    
    // Request Bluetooth device
    const device = await navigator.bluetooth.requestDevice({
      acceptAllDevices: true
    });

    btDiv.innerHTML = `
      🔷 Device Found: ${device.name || 'Unnamed Device'}<br>
      📶 Connected: ${device.gatt.connected ? '✅' : '❌'}<br>
      🆔 ID: ${device.id}
    `;

    _createCloseButton(btDiv, async () => {
      try {
        if (device.gatt.connected) {
          await device.gatt.disconnect();
        }
      } catch (e) { /* ignore disconnect errors */ }
      btDiv.textContent = '';
    });

  } catch (err) {
    if (err.name === 'NotFoundError') {
      btDiv.textContent = "No Bluetooth devices found.";
    } else if (err.name === 'SecurityError') {
      btDiv.textContent = "Bluetooth permission denied.";
    } else {
      btDiv.textContent = "Bluetooth error: " + err.message;
    }
  }
}

// --- 📱 Hotspot Test ---
async function testHotspot() {
  const hotspotDiv = document.getElementById('hotspotResult');
  
  try {
    // Get connection information
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    
    // Check if device is sharing connection
    const isSharing = 'tethering' in connection ? connection.tethering : 'Unknown';
    
    // Get network capabilities
    const capabilities = {
      type: connection ? connection.type : 'Unknown',
      downlink: connection ? (connection.downlink + ' Mbps') : 'Unknown',
      uplink: connection ? (connection.downlinkMax + ' Mbps') : 'Unknown',
      rtt: connection ? (connection.rtt + ' ms') : 'Unknown'
    };

    hotspotDiv.innerHTML = `
      📱 Tethering: ${isSharing === true ? '✅ Active' : 
                      isSharing === false ? '❌ Inactive' : 
                      '❓ Unknown'}<br>
      📶 Network Type: ${capabilities.type}<br>
      ⬇️ Download: ${capabilities.downlink}<br>
      ⬆️ Upload: ${capabilities.uplink}<br>
      🔄 Latency: ${capabilities.rtt}
    `;

  } catch (err) {
    hotspotDiv.textContent = "Hotspot information not available: " + err.message;
  }

  _createCloseButton(hotspotDiv, async () => {
    hotspotDiv.textContent = '';
  });
}

// --- ⌨️ Keyboard Test ---
document.addEventListener('keydown', e => {
  document.getElementById('keyDisplay').textContent = `Key Pressed: ${e.key}`;
});

// --- 🔌 USB Test (WebUSB API, experimental) ---
async function testUSB() {
  const usbDiv = document.getElementById('usbResult');
  if (!navigator.usb) {
    usbDiv.textContent = "WebUSB not supported in this browser.";
    return;
  }

  try {
    const device = await navigator.usb.requestDevice({ filters: [] });
    _usbDevice = device;

    usbDiv.innerHTML = `
      ✅ Device Connected: ${device.productName}<br>
      Vendor ID: ${device.vendorId}
    `;

    // Add a close button that attempts to close the device (if opened) and clears UI
    _createCloseButton(usbDiv, async () => {
      try {
        if (_usbDevice) {
          // Some devices must be opened before closing; attempt gracefully
          try { await _usbDevice.open(); } catch (e) { /* ignore */ }
          try { await _usbDevice.close(); } catch (e) { /* ignore */ }
          _usbDevice = null;
        }
      } catch (err) {
        console.warn('Error closing USB device', err);
      }
      usbDiv.textContent = '';
    });
  } catch (err) {
    usbDiv.textContent = "USB access cancelled or failed: " + err.message;
  }
}

// --- Auto Year Update for Footer ---
function updateYear() {
  const yearElement = document.getElementById('year');
  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }
}

// Run year update when DOM is ready
document.addEventListener('DOMContentLoaded', updateYear);
