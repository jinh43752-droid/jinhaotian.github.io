// Browser-backed status for the prototype; unavailable device data stays unknown.
window.AranyaLiveStatus = function AranyaLiveStatus({ React }) {
  const h = React.createElement;
  const [now, setNow] = React.useState(() => new Date());
  const [online, setOnline] = React.useState(() => navigator.onLine);
  const [battery, setBattery] = React.useState(null);

  React.useEffect(() => {
    let timer;
    let disposed = false;
    let manager;
    const syncTime = () => {
      clearTimeout(timer);
      if (document.hidden) return;
      setNow(new Date());
      timer = setTimeout(syncTime, 60000 - Date.now() % 60000 + 50);
    };
    const syncNetwork = () => setOnline(navigator.onLine);
    const syncBattery = () => {
      if (!disposed && manager) setBattery({ level: manager.level, charging: manager.charging });
    };
    const onVisible = () => { syncTime(); syncNetwork(); syncBattery(); };
    syncTime();
    window.addEventListener('online', syncNetwork);
    window.addEventListener('offline', syncNetwork);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pageshow', onVisible);
    if (typeof navigator.getBattery === 'function') {
      navigator.getBattery().then(value => {
        if (disposed) return;
        manager = value;
        syncBattery();
        manager.addEventListener('levelchange', syncBattery);
        manager.addEventListener('chargingchange', syncBattery);
      }).catch(() => { /* Browser policy can deny battery access. */ });
    }
    return () => {
      disposed = true;
      clearTimeout(timer);
      window.removeEventListener('online', syncNetwork);
      window.removeEventListener('offline', syncNetwork);
      window.removeEventListener('pageshow', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
      manager?.removeEventListener('levelchange', syncBattery);
      manager?.removeEventListener('chargingchange', syncBattery);
    };
  }, []);

  const time = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
  const percentage = battery ? Math.round(battery.level * 100) : null;
  const networkLabel = online ? '网络已连接（浏览器状态）' : '网络已断开';
  const batteryLabel = battery ? `设备电量 ${percentage}%${battery.charging ? '，正在充电' : ''}` : '当前浏览器无法读取设备电量';
  const icon = (children, props = {}) => h('svg', { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, 'aria-hidden': true, ...props }, ...children);
  return h('div', { className: 'live-status', role: 'group', 'aria-label': '设备状态' },
    h('time', { className: 'live-status-time', dateTime: now.toISOString(), 'aria-label': `本地时间 ${time}` }, time),
    h('div', { className: 'live-status-info' },
      h('span', { className: `live-status-network${online ? '' : ' is-offline'}`, role: 'img', 'aria-label': networkLabel, title: networkLabel },
        icon([h('circle', { key: 'globe', cx: 12, cy: 12, r: 9 }), h('path', { key: 'lines', d: 'M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18' }), ...(!online ? [h('path', { key: 'off', d: 'M3 3l18 18', strokeWidth: 2.5 })] : [])]),
        h('span', null, online ? '联网' : '离线')),
      h('span', { className: `live-status-battery${battery && percentage <= 20 && !battery.charging ? ' is-low' : ''}`, role: 'img', 'aria-label': batteryLabel, title: batteryLabel },
        icon([h('rect', { key: 'case', x: 1, y: 4, width: 20, height: 12, rx: 2 }), h('path', { key: 'cap', d: 'M23 8v4' }), ...(battery ? [h('rect', { key: 'level', x: 3, y: 6, width: Math.max(0, 16 * battery.level), height: 8, rx: .5, fill: 'currentColor', stroke: 'none' })] : [h('path', { key: 'unknown', d: 'M8 10h6' })])], { width: 25, height: 20, viewBox: '0 0 25 20' }),
        h('span', null, percentage === null ? '--' : `${percentage}%`),
        battery?.charging && icon([h('path', { key: 'charging', d: 'M13 2L5 14h6l-1 8 9-13h-6z', fill: 'currentColor', stroke: 'none' })], { width: 10, height: 14 }))));
};
