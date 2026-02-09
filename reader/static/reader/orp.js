/**
 * Calculates the Optimal Recognition Point (ORP) index for a given word.
 * The ORP is the character where the eye should focus for fastest recognition.
 * 
 * @param {string} word 
 * @returns {number} The index of the ORP character.
 */
export function calculateORP(word) {
    const len = word.length;
    let orpIndex = 0;

    if (len <= 1) return 0;
    if (len >= 2 && len <= 5) return Math.ceil(len / 2) - 1;
    if (len >= 6 && len <= 9) return Math.ceil(len / 2) - 2;
    if (len >= 10 && len <= 13) return Math.ceil(len / 2) - 3;
    return 4; // Cap for very long words
}

/**
 * Splits a word into prefix, orp character, and suffix.
 * @param {string} word 
 * @returns {{prefix: string, orp: string, suffix: string}}
 */
export function splitWordAtORP(word) {
    const index = calculateORP(word);
    return {
        prefix: word.substring(0, index),
        orp: word[index] || '',
        suffix: word.substring(index + 1)
    };
}
