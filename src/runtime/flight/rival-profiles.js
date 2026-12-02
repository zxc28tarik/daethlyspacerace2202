        function getRivalFlightProfile(r) {
            // B — Pilot Profil Parametreleri (Motor kapasitesi eşit, yalnızca karar eşikleri farklı)
            let lookAheadDist = 1950;
            let safetyMargin = r.radius + 18;
            let overtakeDetectDist = 460;
            let competitorClearance = 34;
            let boostStartEnergy = 28;
            let boostStopEnergy = 8;
            let maxLateralSpeed = 350 * COURSE_WIDTH_SCALE;

            if (r.profile === 'SPEED') {
                lookAheadDist = 1860;
                safetyMargin = r.radius + 16;
                overtakeDetectDist = 500;
                competitorClearance = 32;
                boostStartEnergy = 16; // Düzlüklerde boost'u erken açar ve uzun sürdürür
                boostStopEnergy = 5;
                maxLateralSpeed = 370 * COURSE_WIDTH_SCALE;
            } else if (r.profile === 'CAUTIOUS') {
                lookAheadDist = 2320;
                safetyMargin = r.radius + 28; // Asteroitlere ve gemilere daha geniş güvenlik boşluğu bırakır
                overtakeDetectDist = 540;
                competitorClearance = 44;
                boostStartEnergy = 42;
                boostStopEnergy = 18;
                maxLateralSpeed = 330 * COURSE_WIDTH_SCALE;
            } else if (r.profile === 'AGGRESSIVE') {
                lookAheadDist = 1760;
                safetyMargin = r.radius + 15;
                overtakeDetectDist = 430; // Daha yakın mesafeden sollama fırsatı kollar
                competitorClearance = 30;
                boostStartEnergy = 20;
                boostStopEnergy = 7;
                maxLateralSpeed = 385 * COURSE_WIDTH_SCALE;
            } else {
                // BALANCED
                lookAheadDist = 2020;
                safetyMargin = r.radius + 20;
                overtakeDetectDist = 470;
                competitorClearance = 36;
                boostStartEnergy = 28;
                boostStopEnergy = 8;
                maxLateralSpeed = 350 * COURSE_WIDTH_SCALE;
            }

            return {lookAheadDist, safetyMargin, overtakeDetectDist, competitorClearance, boostStartEnergy, boostStopEnergy, maxLateralSpeed};
        }

