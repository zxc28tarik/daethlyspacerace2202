        // Shared motor capacity; only decision thresholds vary by pilot profile.
        const RIVAL_FLIGHT_PROFILES=Object.freeze({
            SPEED:Object.freeze({lookAheadDist:1860,safetyPadding:16,overtakeDetectDist:500,competitorClearance:32,boostStartEnergy:16,boostStopEnergy:5,lateralSpeed:370}),
            CAUTIOUS:Object.freeze({lookAheadDist:2320,safetyPadding:28,overtakeDetectDist:540,competitorClearance:44,boostStartEnergy:42,boostStopEnergy:18,lateralSpeed:330}),
            AGGRESSIVE:Object.freeze({lookAheadDist:1760,safetyPadding:15,overtakeDetectDist:430,competitorClearance:30,boostStartEnergy:20,boostStopEnergy:7,lateralSpeed:385}),
            BALANCED:Object.freeze({lookAheadDist:2020,safetyPadding:20,overtakeDetectDist:470,competitorClearance:36,boostStartEnergy:28,boostStopEnergy:8,lateralSpeed:350})
        });
        function getRivalFlightProfile(r) {
            const profile=Object.prototype.hasOwnProperty.call(RIVAL_FLIGHT_PROFILES,r.profile)
                ? RIVAL_FLIGHT_PROFILES[r.profile] : RIVAL_FLIGHT_PROFILES.BALANCED;
            const {lookAheadDist,safetyPadding,overtakeDetectDist,competitorClearance,
                boostStartEnergy,boostStopEnergy,lateralSpeed}=profile;
            return {lookAheadDist,safetyMargin:r.radius+safetyPadding,overtakeDetectDist,
                competitorClearance,boostStartEnergy,boostStopEnergy,maxLateralSpeed:lateralSpeed*COURSE_WIDTH_SCALE};
        }

