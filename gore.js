'use strict';

function landscape(now) {
    if (now.getMonth() === 1 && now.getDate() === 3) return 'rojstni-dan.webp';
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return 'ozadja/' + month + '.webp';
}

let midnightTimer;
function updateLandscape() {
    const now = new Date();
    document.body.style.setProperty('--landscape', 'url("' + landscape(now) + '")');
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    clearTimeout(midnightTimer);
    midnightTimer = setTimeout(updateLandscape, midnight - now);
}

updateLandscape();
window.addEventListener('pageshow', updateLandscape);
document.addEventListener('visibilitychange', updateLandscape);
