import _Error from 'isotropic-error';

const _bijouEncoding = {
    decodeBigInt (bytes) {
        const uint8Array = _bijouEncoding._bytesToUint8Array(bytes),

            result = _bijouEncoding._decodeBigIntAt(uint8Array, 0);

        _bijouEncoding._validateComplete(uint8Array, result.byteIndex);

        return result.value;
    },
    decodeBigIntArray (bytes) {
        const uint8Array = _bijouEncoding._bytesToUint8Array(bytes),
            values = [];

        let byteIndex = 0;

        while (byteIndex < uint8Array.length) {
            const result = _bijouEncoding._decodeBigIntAt(uint8Array, byteIndex);

            byteIndex = result.byteIndex;
            values.push(result.value);
        }

        return values;
    },
    decodeBigIntAt (bytes, byteIndex = 0) {
        const uint8Array = _bijouEncoding._bytesToUint8Array(bytes);

        _bijouEncoding._validateByteIndex(uint8Array, byteIndex);

        return _bijouEncoding._decodeBigIntAt(uint8Array, byteIndex);
    },
    * decodeBigIntIterable (bytes) {
        const uint8Array = _bijouEncoding._bytesToUint8Array(bytes);

        let byteIndex = 0;

        while (byteIndex < uint8Array.length) {
            const result = _bijouEncoding._decodeBigIntAt(uint8Array, byteIndex);

            byteIndex = result.byteIndex;

            yield result.value;
        }
    },
    decodeNumber (bytes) {
        const uint8Array = _bijouEncoding._bytesToUint8Array(bytes),

            result = _bijouEncoding._decodeNumberAt(uint8Array, 0);

        _bijouEncoding._validateComplete(uint8Array, result.byteIndex);

        return result.value;
    },
    decodeNumberArray (bytes) {
        const uint8Array = _bijouEncoding._bytesToUint8Array(bytes),
            values = [];

        let byteIndex = 0;

        while (byteIndex < uint8Array.length) {
            const result = _bijouEncoding._decodeNumberAt(uint8Array, byteIndex);

            byteIndex = result.byteIndex;
            values.push(result.value);
        }

        return values;
    },
    decodeNumberAt (bytes, byteIndex = 0) {
        const uint8Array = _bijouEncoding._bytesToUint8Array(bytes);

        _bijouEncoding._validateByteIndex(uint8Array, byteIndex);

        return _bijouEncoding._decodeNumberAt(uint8Array, byteIndex);
    },
    * decodeNumberIterable (bytes) {
        const uint8Array = _bijouEncoding._bytesToUint8Array(bytes);

        let byteIndex = 0;

        while (byteIndex < uint8Array.length) {
            const result = _bijouEncoding._decodeNumberAt(uint8Array, byteIndex);

            byteIndex = result.byteIndex;

            yield result.value;
        }
    },
    decodeString (bytes) {
        const codePoints = [],
            uint8Array = _bijouEncoding._bytesToUint8Array(bytes),

            byteLength = uint8Array.length;

        let byteIndex = 0,
            string = '';

        while (byteIndex < byteLength) {
            const result = _bijouEncoding._decodeCodePointAt(uint8Array, byteIndex);

            byteIndex = result.byteIndex;
            codePoints.push(result.value);

            if (codePoints.length === _bijouEncoding._stringChunkLength) {
                string += String.fromCodePoint(...codePoints);
                codePoints.length = 0;
            }
        }

        return codePoints.length ?
            string + String.fromCodePoint(...codePoints) :
            string;
    },
    encode (value) {
        switch (typeof value) {
            case 'bigint':
                return _bijouEncoding.encodeBigInt(value);
            case 'number':
                return _bijouEncoding.encodeNumber(value);
            case 'string':
                return _bijouEncoding.encodeString(value);
        }

        if (typeof value?.[Symbol.iterator] === 'function') {
            return _bijouEncoding.encodeIterable(value);
        }

        throw _Error({
            details: {
                typeReceived: typeof value
            },
            message: 'Value must be a bigint, number, string, or iterable',
            name: 'TypeError'
        });
    },
    encodeBigInt (value) {
        if (typeof value !== 'bigint') {
            throw _Error({
                details: {
                    typeReceived: typeof value
                },
                message: 'Value must be a bigint',
                name: 'TypeError'
            });
        }

        const unsigned = _bijouEncoding._zigZagBigInt(value);

        if (unsigned <= _bijouEncoding._maximumSafeInteger) {
            const number = Number(unsigned),
                tier = _bijouEncoding._unsignedNumberTier(number),
                uint8Array = new Uint8Array(tier + 1);

            _bijouEncoding._writeUnsignedNumber(uint8Array, 0, number, tier);

            return uint8Array;
        }

        {
            const tier = _bijouEncoding._unsignedBigIntTier(unsigned),
                uint8Array = new Uint8Array(_bijouEncoding._tierByteLength(tier));

            _bijouEncoding._writeUnsignedBigInt(uint8Array, 0, unsigned, tier);

            return uint8Array;
        }
    },
    encodedByteLength (value) {
        switch (typeof value) {
            case 'bigint':
                return _bijouEncoding._unsignedBigIntByteLength(_bijouEncoding._zigZagBigInt(value));
            case 'number':
                _bijouEncoding._validateInteger(value);

                return value >= -_bijouEncoding._maximumSafeMagnitude && value <= _bijouEncoding._maximumSafeMagnitude ?
                    _bijouEncoding._unsignedNumberTier(_bijouEncoding._zigZagNumber(value)) + 1 :
                    _bijouEncoding._unsignedBigIntByteLength(_bijouEncoding._zigZagBigInt(BigInt(value)));
            case 'string':
                return _bijouEncoding._stringByteLength(value);
        }

        throw _Error({
            details: {
                typeReceived: typeof value
            },
            message: 'Value must be a bigint, number, or string',
            name: 'TypeError'
        });
    },
    encodeIterable (value) {
        let byteIndex = 0,
            uint8Array = new Uint8Array(64);

        for (const item of value) {
            let byteLength,
                tier,
                unsigned;

            switch (typeof item) {
                case 'bigint':
                    unsigned = _bijouEncoding._zigZagBigInt(item);

                    if (unsigned <= _bijouEncoding._maximumSafeInteger) {
                        unsigned = Number(unsigned);
                        tier = _bijouEncoding._unsignedNumberTier(unsigned);
                        byteLength = tier + 1;
                    } else {
                        tier = _bijouEncoding._unsignedBigIntTier(unsigned);
                        byteLength = _bijouEncoding._tierByteLength(tier);
                    }

                    break;
                case 'number':
                    _bijouEncoding._validateInteger(item);

                    if (item >= -_bijouEncoding._maximumSafeMagnitude && item <= _bijouEncoding._maximumSafeMagnitude) {
                        unsigned = _bijouEncoding._zigZagNumber(item);
                        tier = _bijouEncoding._unsignedNumberTier(unsigned);
                        byteLength = tier + 1;
                    } else {
                        unsigned = _bijouEncoding._zigZagBigInt(BigInt(item));
                        tier = _bijouEncoding._unsignedBigIntTier(unsigned);
                        byteLength = _bijouEncoding._tierByteLength(tier);
                    }

                    break;
                default:
                    throw _Error({
                        details: {
                            typeReceived: typeof item
                        },
                        message: 'Iterable value must be a bigint or number',
                        name: 'TypeError'
                    });
            }

            if (byteIndex + byteLength > uint8Array.length) {
                let byteCapacity = uint8Array.length * 2;

                while (byteCapacity < byteIndex + byteLength) {
                    byteCapacity *= 2;
                }

                const grownUint8Array = new Uint8Array(byteCapacity);

                grownUint8Array.set(uint8Array.subarray(0, byteIndex));
                uint8Array = grownUint8Array;
            }

            byteIndex = typeof unsigned === 'number' ?
                _bijouEncoding._writeUnsignedNumber(uint8Array, byteIndex, unsigned, tier) :
                _bijouEncoding._writeUnsignedBigInt(uint8Array, byteIndex, unsigned, tier);
        }

        return uint8Array.slice(0, byteIndex);
    },
    encodeNumber (value) {
        _bijouEncoding._validateInteger(value);

        if (value >= -_bijouEncoding._maximumSafeMagnitude && value <= _bijouEncoding._maximumSafeMagnitude) {
            const unsigned = _bijouEncoding._zigZagNumber(value),

                tier = _bijouEncoding._unsignedNumberTier(unsigned),
                uint8Array = new Uint8Array(tier + 1);

            _bijouEncoding._writeUnsignedNumber(uint8Array, 0, unsigned, tier);

            return uint8Array;
        }

        return _bijouEncoding.encodeBigInt(BigInt(value));
    },
    encodeString (value) {
        if (typeof value !== 'string') {
            throw _Error({
                details: {
                    typeReceived: typeof value
                },
                message: 'Value must be a string',
                name: 'TypeError'
            });
        }

        const byteLength = _bijouEncoding._stringByteLength(value),
            codeUnitLength = value.length,
            uint8Array = new Uint8Array(byteLength);

        if (byteLength === codeUnitLength) {
            // Every character encodes as a single byte
            for (let index = 0; index < codeUnitLength; index += 1) {
                uint8Array[index] = value.charCodeAt(index);
            }

            return uint8Array;
        }

        let byteIndex = 0;

        for (let index = 0; index < codeUnitLength; index += 1) {
            const codePoint = value.codePointAt(index);

            if (codePoint <= 246) {
                uint8Array[byteIndex] = codePoint;
                byteIndex += 1;
            } else if (codePoint <= 502) {
                uint8Array[byteIndex] = 247;
                uint8Array[byteIndex + 1] = codePoint - 247;
                byteIndex += 2;
            } else if (codePoint <= 66038) {
                uint8Array[byteIndex] = 248;
                uint8Array[byteIndex + 1] = codePoint - 503 >> 8;
                uint8Array[byteIndex + 2] = codePoint - 503 & 255;
                byteIndex += 3;
            } else {
                uint8Array[byteIndex] = 249;
                uint8Array[byteIndex + 1] = codePoint - 66039 >> 16;
                uint8Array[byteIndex + 2] = codePoint - 66039 >> 8 & 255;
                uint8Array[byteIndex + 3] = codePoint - 66039 & 255;
                byteIndex += 4;
            }

            if (codePoint > 65535) {
                // Skip the trailing surrogate of a surrogate pair
                index += 1;
            }
        }

        return uint8Array;
    },
    _bigIntOffsetOf (tier) {
        const offset = _bijouEncoding._bigIntOffsets[tier];

        if (offset === void null) {
            // OFFSET[n] = 247 + (256^n - 256) / 255
            return 247n + ((1n << BigInt(8 * tier)) - 256n) / 255n;
        }

        return offset;
    },
    _bigIntOffsets: [
        0n,
        247n,
        503n,
        66039n,
        16843255n,
        4311810551n,
        1103823438327n,
        282578800148983n,
        72340172838076919n,
        18519084246547628535n
    ],
    _bytesToUint8Array (bytes) {
        if (bytes instanceof Uint8Array) {
            return bytes;
        }

        if (ArrayBuffer.isView(bytes)) {
            return new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        }

        return new Uint8Array(bytes);
    },
    _decodeBigIntAt (uint8Array, byteIndex) {
        if (byteIndex >= uint8Array.length) {
            throw _Error({
                details: {
                    byteIndex
                },
                message: 'Incomplete bijou sequence',
                name: 'SyntaxError'
            });
        }

        {
            const tag = uint8Array[byteIndex];

            if (tag <= _bijouEncoding._directMaximum) {
                return {
                    byteIndex: byteIndex + 1,
                    value: _bijouEncoding._unZigZagBigInt(BigInt(tag))
                };
            }
        }

        {
            const result = _bijouEncoding._decodeTierAt(uint8Array, byteIndex);

            return {
                byteIndex: result.byteIndex + result.tier,
                value: _bijouEncoding._unZigZagBigInt(_bijouEncoding._readPayloadBigInt(uint8Array, result.byteIndex, result.tier) + _bijouEncoding._bigIntOffsetOf(result.tier))
            };
        }
    },
    _decodeCodePointAt (uint8Array, byteIndex) {
        const tag = uint8Array[byteIndex];

        if (tag <= 246) {
            return {
                byteIndex: byteIndex + 1,
                value: tag
            };
        }

        if (tag <= 249) {
            return _bijouEncoding._decodeCodePointTierAt(uint8Array, byteIndex, tag - _bijouEncoding._tagBase);
        }

        // No code point reaches the fifth tier
        throw _Error({
            details: {
                byteIndex
            },
            message: 'Value is not a valid code point',
            name: 'RangeError'
        });
    },
    _decodeCodePointTierAt (uint8Array, byteIndex, tier) {
        if (byteIndex + 1 + tier > uint8Array.length) {
            throw _Error({
                details: {
                    byteIndex
                },
                message: 'Incomplete bijou sequence',
                name: 'SyntaxError'
            });
        }

        {
            let value;

            switch (tier) {
                case 1:
                    value = uint8Array[byteIndex + 1] + 247;
                    break;
                case 2:
                    value = (uint8Array[byteIndex + 1] << 8 | uint8Array[byteIndex + 2]) + 503;
                    break;
                default:
                    value = (uint8Array[byteIndex + 1] << 16 | uint8Array[byteIndex + 2] << 8 | uint8Array[byteIndex + 3]) + 66039;

                    if (value > _bijouEncoding._maximumCodePoint) {
                        throw _Error({
                            details: {
                                codePoint: value
                            },
                            message: 'Value is not a valid code point',
                            name: 'RangeError'
                        });
                    }
            }

            return {
                byteIndex: byteIndex + 1 + tier,
                value
            };
        }
    },
    _decodeLengthAt (uint8Array, byteIndex) {
        if (byteIndex >= uint8Array.length) {
            throw _Error({
                details: {
                    byteIndex
                },
                message: 'Incomplete bijou sequence',
                name: 'SyntaxError'
            });
        }

        const tag = uint8Array[byteIndex];

        if (tag <= _bijouEncoding._directMaximum) {
            return {
                byteIndex: byteIndex + 1,
                value: tag
            };
        }

        {
            const tier = tag - _bijouEncoding._tagBase;

            if (tier > 6) {
                throw _Error({
                    details: {
                        byteIndex
                    },
                    message: 'Encoded payload length is too large',
                    name: 'RangeError'
                });
            }

            return {
                byteIndex: byteIndex + 1 + tier,
                value: _bijouEncoding._readPayloadNumber(uint8Array, byteIndex + 1, tier) + _bijouEncoding._numberOffsets[tier]
            };
        }
    },
    _decodeNumberAt (uint8Array, byteIndex) {
        if (byteIndex >= uint8Array.length) {
            throw _Error({
                details: {
                    byteIndex
                },
                message: 'Incomplete bijou sequence',
                name: 'SyntaxError'
            });
        }

        {
            const tag = uint8Array[byteIndex];

            if (tag <= 246) {
                return {
                    byteIndex: byteIndex + 1,
                    value: _bijouEncoding._unZigZagNumber(tag)
                };
            }

            if (tag < 253) {
                // Tiers one through six always land inside the safe integer range
                const tier = tag - _bijouEncoding._tagBase;

                if (byteIndex + 1 + tier > uint8Array.length) {
                    throw _Error({
                        details: {
                            byteIndex
                        },
                        message: 'Incomplete bijou sequence',
                        name: 'SyntaxError'
                    });
                }

                let payload = 0;

                for (let index = 1; index <= tier; index += 1) {
                    payload = payload * 256 + uint8Array[byteIndex + index];
                }

                return {
                    byteIndex: byteIndex + 1 + tier,
                    value: _bijouEncoding._unZigZagNumber(payload + _bijouEncoding._numberOffsets[tier])
                };
            }
        }

        {
            const result = _bijouEncoding._decodeBigIntAt(uint8Array, byteIndex);

            if (result.value >= _bijouEncoding._minimumSafeInteger && result.value <= _bijouEncoding._maximumSafeInteger) {
                return {
                    byteIndex: result.byteIndex,
                    value: Number(result.value)
                };
            }

            throw _Error({
                details: {
                    maximumSafeInteger: Number.MAX_SAFE_INTEGER,
                    minimumSafeInteger: Number.MIN_SAFE_INTEGER,
                    value: result.value
                },
                message: 'Value is outside safe integer range',
                name: 'RangeError'
            });
        }
    },
    _decodeTierAt (uint8Array, byteIndex) {
        let payloadByteIndex,
            tier;

        if (uint8Array[byteIndex] === _bijouEncoding._escapeTag) {
            const length = _bijouEncoding._decodeLengthAt(uint8Array, byteIndex + 1);

            payloadByteIndex = length.byteIndex;
            tier = length.value + 9;
        } else {
            payloadByteIndex = byteIndex + 1;
            tier = uint8Array[byteIndex] - _bijouEncoding._tagBase;
        }

        if (payloadByteIndex + tier > uint8Array.length) {
            throw _Error({
                details: {
                    byteIndex
                },
                message: 'Incomplete bijou sequence',
                name: 'SyntaxError'
            });
        }

        return {
            byteIndex: payloadByteIndex,
            tier
        };
    },
    _directMaximum: 246,
    _escapeTag: 255,
    _lengthByteLength (length) {
        return _bijouEncoding._unsignedNumberTier(length) + 1;
    },
    _maximumCodePoint: 1114111,
    _maximumDirectTier: 8,
    _maximumSafeInteger: BigInt(Number.MAX_SAFE_INTEGER),
    _maximumSafeMagnitude: 2 ** 52,
    _minimumSafeInteger: BigInt(Number.MIN_SAFE_INTEGER),
    _numberOffsets: [
        0,
        247,
        503,
        66039,
        16843255,
        4311810551,
        1103823438327,
        282578800148983
    ],
    _readPayloadBigInt (uint8Array, byteIndex, tier) {
        if (tier > 8) {
            return BigInt(`0x${uint8Array.subarray(byteIndex, byteIndex + tier).toHex()}`);
        }

        let value = 0n;

        for (let index = 0; index < tier; index += 1) {
            value = value << 8n | BigInt(uint8Array[byteIndex + index]);
        }

        return value;
    },
    _readPayloadNumber (uint8Array, byteIndex, tier) {
        let value = 0;

        for (let index = 0; index < tier; index += 1) {
            value = value * 256 + uint8Array[byteIndex + index];
        }

        return value;
    },
    _stringByteLength (value) {
        const codeUnitLength = value.length;

        let byteLength = 0;

        for (let index = 0; index < codeUnitLength; index += 1) {
            const codeUnit = value.charCodeAt(index);

            if (codeUnit <= 246) {
                byteLength += 1;
            } else if (codeUnit <= 502) {
                byteLength += 2;
            } else if (codeUnit >= 55296 && codeUnit <= 56319 && index + 1 < codeUnitLength) {
                const trailingCodeUnit = value.charCodeAt(index + 1);

                if (trailingCodeUnit >= 56320 && trailingCodeUnit <= 57343) {
                    // A surrogate pair encodes one character in the third or fourth tier
                    byteLength += value.codePointAt(index) <= 66038 ?
                        3 :
                        4;
                    index += 1;
                } else {
                    byteLength += 3;
                }
            } else {
                byteLength += 3;
            }
        }

        return byteLength;
    },
    _stringChunkLength: 4096,
    _tagBase: 246,
    _tierByteLength (tier) {
        return tier <= _bijouEncoding._maximumDirectTier ?
            tier + 1 :
            tier + 1 + _bijouEncoding._lengthByteLength(tier - 9);
    },
    _unsignedBigIntByteLength (unsigned) {
        return unsigned <= _bijouEncoding._maximumSafeInteger ?
            _bijouEncoding._unsignedNumberTier(Number(unsigned)) + 1 :
            _bijouEncoding._tierByteLength(_bijouEncoding._unsignedBigIntTier(unsigned));
    },
    _unsignedBigIntTier (unsigned) {
        let tier = unsigned.toString(16).length + 1 >> 1;

        if (unsigned < _bijouEncoding._bigIntOffsetOf(tier)) {
            tier -= 1;
        }

        return tier;
    },
    _unsignedNumberTier (unsigned) {
        let tier = 0;

        while (tier < 7 && unsigned >= _bijouEncoding._numberOffsets[tier + 1]) {
            tier += 1;
        }

        return tier;
    },
    _unZigZagBigInt (unsigned) {
        return unsigned & 1n ?
            -((unsigned + 1n) / 2n) :
            unsigned / 2n;
    },
    _unZigZagNumber (unsigned) {
        return unsigned & 1 ?
            -(unsigned + 1) / 2 :
            unsigned / 2;
    },
    _validateByteIndex (uint8Array, byteIndex) {
        if (!Number.isInteger(byteIndex) || byteIndex < 0 || byteIndex >= uint8Array.length) {
            throw _Error({
                details: {
                    byteIndex,
                    byteLength: uint8Array.length
                },
                message: 'Byte index is outside the bounds of the data',
                name: 'RangeError'
            });
        }
    },
    _validateComplete (uint8Array, byteIndex) {
        if (byteIndex !== uint8Array.length) {
            throw _Error({
                details: {
                    byteIndex,
                    byteLength: uint8Array.length
                },
                message: 'Unexpected data after bijou value',
                name: 'SyntaxError'
            });
        }
    },
    _validateInteger (value) {
        if (!Number.isInteger(value)) {
            throw _Error({
                details: {
                    value
                },
                message: 'Number value must be an integer',
                name: 'TypeError'
            });
        }
    },
    _writeUnsignedBigInt (uint8Array, byteIndex, unsigned, tier) {
        if (tier > _bijouEncoding._maximumDirectTier) {
            uint8Array[byteIndex] = _bijouEncoding._escapeTag;
            byteIndex = _bijouEncoding._writeUnsignedNumber(uint8Array, byteIndex + 1, tier - 9, _bijouEncoding._unsignedNumberTier(tier - 9));
        } else {
            uint8Array[byteIndex] = _bijouEncoding._tagBase + tier;
            byteIndex += 1;
        }

        {
            let payload = unsigned - _bijouEncoding._bigIntOffsetOf(tier);

            if (tier > 8) {
                uint8Array.set(Uint8Array.fromHex(payload.toString(16).padStart(tier * 2, '0')), byteIndex);

                return byteIndex + tier;
            }

            for (let index = byteIndex + tier - 1; index >= byteIndex; index -= 1) {
                uint8Array[index] = Number(payload & 255n);
                payload >>= 8n;
            }
        }

        return byteIndex + tier;
    },
    _writeUnsignedNumber (uint8Array, byteIndex, unsigned, tier) {
        if (tier === 0) {
            uint8Array[byteIndex] = unsigned;

            return byteIndex + 1;
        }

        uint8Array[byteIndex] = _bijouEncoding._tagBase + tier;
        byteIndex += 1;

        let payload = unsigned - _bijouEncoding._numberOffsets[tier];

        if (tier <= 4) {
            for (let index = byteIndex + tier - 1; index >= byteIndex; index -= 1) {
                uint8Array[index] = payload & 255;
                payload >>>= 8;
            }

            return byteIndex + tier;
        }

        for (let index = byteIndex + tier - 1; index >= byteIndex; index -= 1) {
            uint8Array[index] = payload % 256;
            payload = Math.floor(payload / 256);
        }

        return byteIndex + tier;
    },
    _zigZagBigInt (value) {
        return value < 0n ?
            -2n * value - 1n :
            2n * value;
    },
    _zigZagNumber (value) {
        return value < 0 ?
            -2 * value - 1 :
            2 * value;
    }
};

export default _bijouEncoding;
