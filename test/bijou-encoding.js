import _bijouEncoding from '../lib/bijou-encoding.js';
import {
    Buffer as _Buffer
} from 'node:buffer';
import _chai from 'isotropic-dev-dependencies/lib/chai.js';
import _test from 'node:test';

const _bytesByBigIntMap = new Map([[
        -1606938044258990275541962092341162602522202993782792835301376n,
        '/xEA/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+CA=='
    ], [
        -18446744073709551616n,
        '/wAA/v7+/v7+/gg='
    ], [
        -9223372036854775808n,
        '/v7+/v7+/v4I'
    ], [
        -33020n,
        '+QAAAA=='
    ], [
        -33019n,
        '+P/+'
    ], [
        -252n,
        '+AAA'
    ], [
        -124n,
        '9wA='
    ], [
        -123n,
        '9Q=='
    ], [
        -1n,
        'AQ=='
    ], [
        0n,
        'AA=='
    ], [
        1n,
        'Ag=='
    ], [
        123n,
        '9g=='
    ], [
        124n,
        '9wE='
    ], [
        252n,
        '+AAB'
    ], [
        33019n,
        '+P//'
    ], [
        33020n,
        '+QAAAQ=='
    ], [
        9223372036854775808n,
        '/v7+/v7+/v4J'
    ], [
        18446744073709551616n,
        '/wAA/v7+/v7+/gk='
    ], [
        1606938044258990275541962092341162602522202993782792835301376n,
        '/xEA/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+CQ=='
    ]]),
    _bytesByCodePointMap = new Map([[
        0,
        'AA=='
    ], [
        65,
        'QQ=='
    ], [
        246,
        '9g=='
    ], [
        247,
        '9wA='
    ], [
        502,
        '9/8='
    ], [
        503,
        '+AAA'
    ], [
        20013,
        '+Ew2'
    ], [
        66038,
        '+P//'
    ], [
        66039,
        '+QAAAA=='
    ], [
        1114111,
        '+Q/+CA=='
    ]]),
    _concatenate = uint8Arrays => {
        const uint8Array = new Uint8Array(uint8Arrays.reduce((byteLength, item) => byteLength + item.length, 0));

        let byteIndex = 0;

        for (const item of uint8Arrays) {
            uint8Array.set(item, byteIndex);
            byteIndex += item.length;
        }

        return uint8Array;
    },
    _expectThrow = (fn, name, message) => {
        let thrown;

        try {
            fn();
        } catch (error) {
            thrown = error;
        }

        _chai.expect(thrown, `expected ${name}: ${message}`).to.be.an('error');
        _chai.expect(thrown.name).to.equal(name);
        _chai.expect(thrown.message).to.equal(message);
    },
    _randomBigInt = bitLength => {
        let value = 0n;

        for (let index = 0; index < bitLength; index += 1) {
            value = value << 1n | BigInt(Math.random() < 0.5 ?
                0 :
                1);
        }

        return Math.random() < 0.5 ?
            -value :
            value;
    };

_test.describe('bijouEncoding', () => {
    _test.it('should export an object with a public interface', () => {
        _chai.expect(_bijouEncoding).to.be.an('object');

        for (const name of [
            'decodeBigInt',
            'decodeBigIntArray',
            'decodeBigIntAt',
            'decodeBigIntIterable',
            'decodeNumber',
            'decodeNumberArray',
            'decodeNumberAt',
            'decodeNumberIterable',
            'decodeString',
            'encode',
            'encodeBigInt',
            'encodedByteLength',
            'encodeIterable',
            'encodeNumber',
            'encodeString'
        ]) {
            _chai.expect(_bijouEncoding).to.have.property(name).that.is.a('function');
        }
    });

    _test.it('should encode bigInts', () => {
        for (const [
            value,
            base64String
        ] of _bytesByBigIntMap) {
            const result = _bijouEncoding.encodeBigInt(value);

            _chai.expect(result).to.be.a('uint8array');
            _chai.expect(result.toBase64()).to.equal(base64String);
            _chai.expect(_bijouEncoding.encodedByteLength(value)).to.equal(result.length);
        }
    });

    _test.it('should decode bigInts', () => {
        for (const [
            value,
            base64String
        ] of _bytesByBigIntMap) {
            _chai.expect(_bijouEncoding.decodeBigInt(Uint8Array.fromBase64(base64String))).to.equal(value);
        }
    });

    _test.it('should encode and decode code points', () => {
        for (const [
            codePoint,
            base64String
        ] of _bytesByCodePointMap) {
            const value = String.fromCodePoint(codePoint),

                result = _bijouEncoding.encodeString(value);

            _chai.expect(result.toBase64()).to.equal(base64String);
            _chai.expect(_bijouEncoding.decodeString(result)).to.equal(value);
            _chai.expect(_bijouEncoding.encodedByteLength(value)).to.equal(result.length);
        }
    });

    _test.it('should round trip numbers of every magnitude', () => {
        for (const value of [
            0,
            1,
            -1,
            123,
            -123,
            124,
            -124,
            2 ** 31,
            -(2 ** 31),
            2 ** 48,
            2 ** 52,
            2 ** 52 + 1,
            -(2 ** 52) - 1,
            2 ** 53 - 1,
            Number.MAX_SAFE_INTEGER,
            Number.MIN_SAFE_INTEGER
        ]) {
            const result = _bijouEncoding.encodeNumber(value);

            _chai.expect(_bijouEncoding.decodeNumber(result)).to.equal(value);
            _chai.expect(_bijouEncoding.encodedByteLength(value)).to.equal(result.length);
            _chai.expect(_bijouEncoding.decodeBigInt(result)).to.equal(BigInt(value));
            _chai.expect(Array.from(_bijouEncoding.encode(value))).to.deep.equal(Array.from(result));
        }

        for (let value = -5000; value <= 5000; value += 1) {
            _chai.expect(_bijouEncoding.decodeNumber(_bijouEncoding.encodeNumber(value))).to.equal(value);
        }
    });

    _test.it('should round trip bigInts of every magnitude', () => {
        for (let bitLength = 1; bitLength <= 600; bitLength += 1) {
            const value = (1n << BigInt(bitLength)) - 1n;

            for (const item of [
                value,
                -value,
                value + 1n,
                -value - 1n
            ]) {
                const result = _bijouEncoding.encodeBigInt(item);

                _chai.expect(_bijouEncoding.decodeBigInt(result)).to.equal(item);
                _chai.expect(_bijouEncoding.encodedByteLength(item)).to.equal(result.length);
                _chai.expect(Array.from(_bijouEncoding.encode(item))).to.deep.equal(Array.from(result));
            }
        }

        for (let iteration = 0; iteration < 2000; iteration += 1) {
            const value = _randomBigInt(1 + Math.floor(Math.random() * 400));

            _chai.expect(_bijouEncoding.decodeBigInt(_bijouEncoding.encodeBigInt(value))).to.equal(value);
        }
    });

    _test.it('should encode and decode strings', () => {
        for (const value of [
            '',
            'a',
            'Hello, world!',
            'Iñtërnâtiônàlizætiøn',
            'Hello 世界 🌍 café Привет',
            '\u00F6\u00F7\u01F6\u01F7\uFFFD',
            '👨‍👩‍👧‍👦',
            '\uD800',
            '\uDFFF',
            'a\uD800b',
            '\uD800\uD800',
            String.fromCodePoint(65536),
            String.fromCodePoint(66038),
            String.fromCodePoint(66039),
            String.fromCodePoint(1114111)
        ]) {
            const result = _bijouEncoding.encodeString(value);

            _chai.expect(_bijouEncoding.decodeString(result)).to.equal(value);
            _chai.expect(_bijouEncoding.encodedByteLength(value)).to.equal(result.length);
            _chai.expect(Array.from(_bijouEncoding.encode(value))).to.deep.equal(Array.from(result));
        }
    });

    _test.it('should decode strings larger than the internal chunk size', () => {
        for (const length of [
            4095,
            4096,
            4097,
            8192,
            100000
        ]) {
            const value = 'a'.repeat(length);

            _chai.expect(_bijouEncoding.decodeString(_bijouEncoding.encodeString(value))).to.equal(value);
        }

        {
            const value = '☃'.repeat(50000);

            _chai.expect(_bijouEncoding.decodeString(_bijouEncoding.encodeString(value))).to.equal(value);
        }
    });

    _test.it('should encode and decode iterables', () => {
        for (const values of [
            [],
            [
                0
            ],
            [
                1,
                -1,
                1000,
                -1000
            ],
            [
                1n,
                -1n,
                2n ** 100n,
                -(2n ** 100n)
            ],
            [
                0,
                2n ** 70n,
                Number.MAX_SAFE_INTEGER,
                Number.MIN_SAFE_INTEGER,
                -7n
            ],
            Array.from({
                length: 500
            }, (ignore, index) => index * 37),
            [
                2n ** 3000n,
                1n,
                -(2n ** 2000n)
            ]
        ]) {
            const result = _bijouEncoding.encodeIterable(values);

            _chai.expect(_bijouEncoding.decodeBigIntArray(result)).to.deep.equal(values.map(BigInt));
            _chai.expect(_bijouEncoding.decodeBigIntIterable(result).toArray()).to.deep.equal(values.map(BigInt));
            _chai.expect(Array.from(_bijouEncoding.encode(values))).to.deep.equal(Array.from(result));
        }

        {
            const values = [
                    1,
                    -2,
                    300
                ],

                result = _bijouEncoding.encodeIterable(values);

            _chai.expect(_bijouEncoding.decodeNumberArray(result)).to.deep.equal(values);
            _chai.expect(_bijouEncoding.decodeNumberIterable(result).toArray()).to.deep.equal(values);
            _chai.expect(Array.from(_bijouEncoding.encode(new Set(values)))).to.deep.equal(Array.from(result));
        }
    });

    _test.it('should decode incrementally', () => {
        const data = _bijouEncoding.encodeIterable([
            300,
            -7,
            5
        ]);

        _chai.expect(_bijouEncoding.decodeBigIntAt(data)).to.deep.equal({
            byteIndex: 3,
            value: 300n
        });
        _chai.expect(_bijouEncoding.decodeNumberAt(data, 3)).to.deep.equal({
            byteIndex: 4,
            value: -7
        });
        _chai.expect(_bijouEncoding.decodeNumberAt(data, 4)).to.deep.equal({
            byteIndex: 5,
            value: 5
        });
    });

    _test.it('should support length prefixed framing', () => {
        const parts = [],
            strings = [
                'hello',
                '世界',
                '🌍 mixed ünicode',
                ''
            ];

        for (const value of strings) {
            parts.push(_bijouEncoding.encodeNumber(_bijouEncoding.encodedByteLength(value)), _bijouEncoding.encodeString(value));
        }

        {
            const message = _concatenate(parts),
                values = [];

            let byteIndex = 0;

            while (byteIndex < message.length) {
                const header = _bijouEncoding.decodeNumberAt(message, byteIndex);

                values.push(_bijouEncoding.decodeString(message.subarray(header.byteIndex, header.byteIndex + header.value)));
                byteIndex = header.byteIndex + header.value;
            }

            _chai.expect(values).to.deep.equal(strings);
        }
    });

    _test.it('should decode empty data as empty collections', () => {
        const emptyData = new Uint8Array();

        _chai.expect(_bijouEncoding.decodeBigIntArray(emptyData)).to.deep.equal([]);
        _chai.expect(_bijouEncoding.decodeBigIntIterable(emptyData).toArray()).to.deep.equal([]);
        _chai.expect(_bijouEncoding.decodeNumberArray(emptyData)).to.deep.equal([]);
        _chai.expect(_bijouEncoding.decodeNumberIterable(emptyData).toArray()).to.deep.equal([]);
        _chai.expect(_bijouEncoding.decodeString(emptyData)).to.equal('');

        _expectThrow(() => _bijouEncoding.decodeBigInt(emptyData), 'SyntaxError', 'Incomplete bijou sequence');
        _expectThrow(() => _bijouEncoding.decodeNumber(emptyData), 'SyntaxError', 'Incomplete bijou sequence');
    });

    _test.it('should be able to decode from a variety of formats', () => {
        const bytes = [
            248,
            0,
            1
        ];

        _chai.expect(_bijouEncoding.decodeNumber(new Uint8Array(bytes))).to.equal(252);
        _chai.expect(_bijouEncoding.decodeNumber(new Uint8Array(bytes).buffer)).to.equal(252);
        _chai.expect(_bijouEncoding.decodeNumber(_Buffer.from(bytes))).to.equal(252);
        _chai.expect(_bijouEncoding.decodeNumber(bytes)).to.equal(252);
        _chai.expect(_bijouEncoding.decodeNumber(new DataView(new Uint8Array(bytes).buffer))).to.equal(252);
        _chai.expect(_bijouEncoding.decodeNumber(new Int8Array([
            -8,
            0,
            1
        ]))).to.equal(252);
        _chai.expect(_bijouEncoding.decodeNumber(new Uint8Array([
            0,
            0,
            248,
            0,
            1
        ]).subarray(2))).to.equal(252);
    });

    _test.it('should reject values that cannot be encoded', () => {
        _expectThrow(() => _bijouEncoding.encode(true), 'TypeError', 'Value must be a bigint, number, string, or iterable');
        _expectThrow(() => _bijouEncoding.encode(null), 'TypeError', 'Value must be a bigint, number, string, or iterable');
        _expectThrow(() => _bijouEncoding.encode(), 'TypeError', 'Value must be a bigint, number, string, or iterable');
        _expectThrow(() => _bijouEncoding.encode({
            [Symbol.iterator]: 5
        }), 'TypeError', 'Value must be a bigint, number, string, or iterable');
        _expectThrow(() => _bijouEncoding.encodeBigInt(42), 'TypeError', 'Value must be a bigint');
        _expectThrow(() => _bijouEncoding.encodeString(42), 'TypeError', 'Value must be a string');
        _expectThrow(() => _bijouEncoding.encodeNumber(Math.PI), 'TypeError', 'Number value must be an integer');
        _expectThrow(() => _bijouEncoding.encodeNumber(NaN), 'TypeError', 'Number value must be an integer');
        _expectThrow(() => _bijouEncoding.encodeIterable([
            '3'
        ]), 'TypeError', 'Iterable value must be a bigint or number');
        _expectThrow(() => _bijouEncoding.encodeIterable([
            Math.PI
        ]), 'TypeError', 'Number value must be an integer');
        _expectThrow(() => _bijouEncoding.encodedByteLength(true), 'TypeError', 'Value must be a bigint, number, or string');
        _expectThrow(() => _bijouEncoding.encodedByteLength(Math.PI), 'TypeError', 'Number value must be an integer');
    });

    _test.it('should fail to decode incomplete data', () => {
        for (const bytes of [[
            248
        ], [
            248,
            0
        ], [
            255
        ], [
            255,
            0
        ], [
            255,
            2,
            0,
            0
        ]]) {
            _expectThrow(() => _bijouEncoding.decodeBigInt(new Uint8Array(bytes)), 'SyntaxError', 'Incomplete bijou sequence');
            _expectThrow(() => _bijouEncoding.decodeNumber(new Uint8Array(bytes)), 'SyntaxError', 'Incomplete bijou sequence');
            _expectThrow(() => _bijouEncoding.decodeBigIntArray(new Uint8Array(bytes)), 'SyntaxError', 'Incomplete bijou sequence');
        }

        // A string decoder rejects a truncated character too, but only where the tag could have been a character in the first place
        for (const bytes of [[
            248
        ], [
            248,
            0
        ], [
            249,
            0
        ]]) {
            _expectThrow(() => _bijouEncoding.decodeString(new Uint8Array(bytes)), 'SyntaxError', 'Incomplete bijou sequence');
        }

        _expectThrow(() => _bijouEncoding.decodeString(new Uint8Array([
            255
        ])), 'RangeError', 'Value is not a valid code point');
    });

    _test.it('should fail to decode trailing data as a single value', () => {
        const data = _bijouEncoding.encodeIterable([
            1,
            2
        ]);

        _expectThrow(() => _bijouEncoding.decodeBigInt(data), 'SyntaxError', 'Unexpected data after bijou value');
        _expectThrow(() => _bijouEncoding.decodeNumber(data), 'SyntaxError', 'Unexpected data after bijou value');
    });

    _test.it('should fail to decode numbers outside the safe integer range', () => {
        _expectThrow(() => _bijouEncoding.decodeNumber(_bijouEncoding.encodeBigInt(BigInt(Number.MAX_SAFE_INTEGER) * 4n)), 'RangeError', 'Value is outside safe integer range');
        _expectThrow(() => _bijouEncoding.decodeNumber(_bijouEncoding.encodeBigInt(BigInt(Number.MIN_SAFE_INTEGER) * 4n)), 'RangeError', 'Value is outside safe integer range');
        _expectThrow(() => _bijouEncoding.decodeNumberArray(_bijouEncoding.encodeBigInt(2n ** 200n)), 'RangeError', 'Value is outside safe integer range');
    });

    _test.it('should fail to decode an unreasonable payload length', () => {
        _expectThrow(() => _bijouEncoding.decodeBigInt(new Uint8Array([
            255,
            253,
            0,
            0,
            0,
            0,
            0,
            0,
            0
        ])), 'RangeError', 'Encoded payload length is too large');
    });

    _test.it('should fail to decode invalid byte indexes', () => {
        const data = _bijouEncoding.encodeNumber(1);

        for (const byteIndex of [
            -1,
            1.5,
            1,
            100
        ]) {
            _expectThrow(() => _bijouEncoding.decodeBigIntAt(data, byteIndex), 'RangeError', 'Byte index is outside the bounds of the data');
            _expectThrow(() => _bijouEncoding.decodeNumberAt(data, byteIndex), 'RangeError', 'Byte index is outside the bounds of the data');
        }
    });

    _test.it('should fail to decode strings containing invalid code points', () => {
        // Within the code point tiers, but above the maximum code point
        _expectThrow(() => _bijouEncoding.decodeString(new Uint8Array([
            249,
            255,
            255,
            255
        ])), 'RangeError', 'Value is not a valid code point');

        // Beyond the code point tiers entirely
        _expectThrow(() => _bijouEncoding.decodeString(new Uint8Array([
            250,
            0,
            0,
            0,
            0
        ])), 'RangeError', 'Value is not a valid code point');

        _chai.expect(_bijouEncoding.decodeString(new Uint8Array([
            249,
            15,
            254,
            8
        ]))).to.equal(String.fromCodePoint(1114111));
    });

    _test.it('should be canonical by construction', () => {
        let decodable = 0;

        for (let iteration = 0; iteration < 40000; iteration += 1) {
            const bytes = new Uint8Array(1 + Math.floor(Math.random() * 12));

            for (let index = 0; index < bytes.length; index += 1) {
                bytes[index] = Math.floor(Math.random() * 256);
            }

            let result;

            try {
                result = _bijouEncoding.decodeBigIntAt(bytes, 0);
            } catch {
                continue;
            }

            decodable += 1;

            // Re-encoding any decodable prefix must reproduce it exactly. There is no second encoding of the same value for a decoder to accept.
            _chai.expect(Array.from(_bijouEncoding.encodeBigInt(result.value))).to.deep.equal(Array.from(bytes.subarray(0, result.byteIndex)));
        }

        _chai.expect(decodable).to.be.above(1000);
    });
});
