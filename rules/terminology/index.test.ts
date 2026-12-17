import TextLintTester from 'textlint-tester';
import { describe, expect, test } from 'vitest';
import rule, {
  findWord,
  getAdvancedRegExp,
  getExactMatchRegExp,
  getMultipleWordRegExp,
  getReplacement,
  getTerms,
} from './index.js';

const tester = new TextLintTester();

describe(getTerms, () => {
  test('should load default terms', () => {
    const result = getTerms(true, [], []);
    expect(result).toContain('Airbnb');
  });

  test('should load user terms', () => {
    const result = getTerms(false, ['coffee'], []);
    expect(result).not.toContain('Airbnb');
    expect(result).toContain('coffee');
  });

  test('should append user terms to defaults', () => {
    const result = getTerms(true, ['coffee'], []);
    expect(result).toContain('Airbnb');
    expect(result).toContain('coffee');
  });

  test('should load user terms from a file', () => {
    const result = getTerms(false, './test/terms.jsonc', []);
    expect(result).not.toContain('Airbnb');
    expect(result[0]).toContain('pizza');
  });

  test('should remove the excluded terms', () => {
    const result = getTerms(true, ['coffee', 'mocha'], ['CSS', 'coffee']);
    expect(result).not.toContain('CSS');
    expect(result).not.toContain('coffee');
    expect(result).toContain('mocha');
    expect(
      result.some((term) => Array.isArray(term) && term[1] === 'Node.js')
    ).toBe(true);
  });

  test('should remove the excluded terms (defined as Array)', () => {
    const result = getTerms(true, [], ['Node[ .]?js']);
    expect(
      result.some((term) => Array.isArray(term) && term[1] === 'Node.js')
    ).toBe(false);
  });
});

describe(findWord, () => {
  test('should find a word in an array ignoring the case', () => {
    const result = findWord(['pasta', 'piZZa', 'coffee'], 'Pizza');
    expect(result).toBe('piZZa');
  });
});

describe(getMultipleWordRegExp, () => {
  const variants = ['JavaScript', 'webpack'];

  test('should match a pattern as a full word', () => {
    const result = new RegExp(getMultipleWordRegExp(variants), 'igm').exec(
      'My JavaScript is good'
    );
    expect(result).toContain('JavaScript');
  });

  test('should not match a pattern in the middle of a word', () => {
    const result = new RegExp(getMultipleWordRegExp(variants), 'igm').exec(
      'Foo superwebpacky bar'
    );
    expect(result).toBeNull();
  });

  test('should not match a pattern at the beginning of a string', () => {
    const result = new RegExp(getMultipleWordRegExp(variants), 'igm').exec(
      'webpack bar'
    );
    expect(result).toContain('webpack');
  });

  test('should not match a pattern at the end of a string', () => {
    const result = new RegExp(getMultipleWordRegExp(variants), 'igm').exec(
      'foo webpack'
    );
    expect(result).toContain('webpack');
  });

  test('should not match a pattern at the beginning of a word with a hyphen', () => {
    const result = new RegExp(getMultipleWordRegExp(variants), 'igm').exec(
      'Foo webpack-ish bar'
    );
    expect(result).toBeNull();
  });

  test('should not match a pattern in at the end of a word with a hyphen', () => {
    const result = new RegExp(getMultipleWordRegExp(variants), 'igm').exec(
      'Foo uber-webpack bar'
    );
    expect(result).toBeNull();
  });

  test('should not match a pattern in at the middle of a word with hyphens', () => {
    const result = new RegExp(getMultipleWordRegExp(variants), 'igm').exec(
      'Foo uber-webpack-ish bar'
    );
    expect(result).toBeNull();
  });

  test('should match a pattern at the end of a sentence', () => {
    const result = new RegExp(getMultipleWordRegExp(variants), 'igm').exec(
      'My javascript.'
    );
    expect(result).toContain('javascript');
  });

  test('should match a pattern at the end of a sentence in the middle of a string', () => {
    const result = new RegExp(getMultipleWordRegExp(variants), 'igm').exec(
      'My javascript. My webpack.'
    );
    expect(result).toContain('javascript');
  });

  test.each([
    ['Bad Javascript. Is it bad?'],
    ['Bad Javascript, is it bad?'],
    ['Bad Javascript; is it bad?'],
    ['Bad (Javascript) is it bad?'],
    ['Bad "Javascript" is it bad?'],
    ["Bad 'Javascript' is it bad?"],
    ['Bad “Javascript” is it bad?'],
    ['Bad ‘Javascript’ is it bad?'],
    ['Bad "Javascript", is it bad?'],
    ['Bad Javascript: is this true?'],
    ['Bad Javascript!'],
    ['Bad Javascript?'],
  ])('should match a pattern regardless of punctuation: %s', (string) => {
    const result = new RegExp(getMultipleWordRegExp(variants), 'igm').exec(
      string
    );
    expect(result).toContain('Javascript');
  });

  test('should not match a pattern in as a part of a file name', () => {
    const result = new RegExp(getMultipleWordRegExp(variants), 'igm').exec(
      'javascript.md'
    );
    expect(result).toBeNull();
  });

  test('should match a pattern regardless of its case', () => {
    const result = new RegExp(getMultipleWordRegExp(variants), 'igm').exec(
      'Javascript is good'
    );
    expect(result).toContain('Javascript');
  });

  test('should match several variants', () => {
    const regexp = new RegExp(getMultipleWordRegExp(variants), 'igm');
    const text = 'My JavaScript is better than your webpack';
    const result1 = regexp.exec(text);
    expect(result1).toContain('JavaScript');
    const result2 = regexp.exec(text);
    expect(result2).toContain('webpack');
  });
});

describe(getExactMatchRegExp, () => {
  test('returned RegExp should match exact term', () => {
    const regexp = new RegExp(getExactMatchRegExp('webpack'), 'igm');
    expect(regexp.test('Webpack')).toBe(true);
  });

  test.each([
    ['Javascript.'],
    ['Javascript,'],
    ['Javascript;'],
    ['(Javascript)'],
    ['"Javascript"'],
    ["'Javascript'"],
    ['"Javascript",'],
  ])('should match a pattern regardless of punctuation: %s', (string) => {
    const regexp = new RegExp(getExactMatchRegExp('javascript'), 'igm');
    expect(regexp.test(string)).toBe(true);
  });

  test('returned RegExp should not match in the middle of the word', () => {
    const regexp = new RegExp(getExactMatchRegExp('webpack'), 'igm');
    expect(regexp.test(`FooWebpack`)).toBe(false);
    expect(regexp.test(`WebpackFoo`)).toBe(false);
    expect(regexp.test(`FooWebpackFoo`)).toBe(false);
  });
});

describe(getAdvancedRegExp, () => {
  test('should return an exact match regexp', () => {
    const regexp = new RegExp(getAdvancedRegExp('bug[- ]fix(es)?'), 'igm');
    expect(regexp.test('bug-fix')).toBe(true);
  });

  test('should return regexp as is if it has look behinds', () => {
    const regexp = new RegExp(
      getAdvancedRegExp(String.raw`(?<=(?:\w+[^.?!])? )base64\b`),
      'igm'
    );
    expect(regexp.test('use Base64')).toBe(true);
  });

  test('should return regexp as is if it has positive look ahead', () => {
    const regexp = new RegExp(
      getAdvancedRegExp(String.raw`base64(?= \w)`),
      'igm'
    );
    expect(regexp.test('Base64 foo')).toBe(true);
  });

  test('should return regexp as is if it has negative look ahead', () => {
    const regexp = new RegExp(
      getAdvancedRegExp(String.raw`base64(?! \w)`),
      'igm'
    );
    expect(regexp.test('Base64')).toBe(true);
    expect(regexp.test('Base64 foo')).toBe(false);
  });

  test('should not match words inside filenames', () => {
    const regexp = new RegExp(
      getAdvancedRegExp(String.raw`(?<![\.-])css\b`),
      'igm'
    );
    expect(regexp.test('typings.for.css.modules.loader')).toBe(false);
    expect(regexp.test('typings-for-css-modules-loader')).toBe(false);
    expect(regexp.test('typings_for_css_modules_loader')).toBe(false);
    expect(regexp.test('typings for css modules loader')).toBe(true);
  });
});

describe(getReplacement, () => {
  test('should return a replacement from an array of words', () => {
    const result = getReplacement(
      'JavaScript',
      ['npm', 'JavaScript', 'webpack'],
      'Javascript'
    );
    expect(result).toBe('JavaScript');
  });

  test('should return a replacement for a pattern', () => {
    const result = getReplacement('bug[- ]fix(es?)', 'bugfix$1', 'bug-fixes');
    expect(result).toBe('bugfixes');
  });
});

test('terminology', () => {
  tester.run('terminology', rule, {
    valid: [
      { text: 'My JavaScript is good' },
      // Should skip code examples
      { text: 'My `javascript` is good' },
      // Should skip URLs
      { text: 'My [code](http://example.com/javascript) is good' },
      // Should keep a capital letter at the beginning of a sentence
      { text: 'Webpack is good' },
      // Should keep the case of a term that starts with a lowercase letter and
      // has capitals inside at the beginning of a sentence
      { text: 'iOS is good' },
      { text: 'gRPC is fast' },
      { text: 'It is fast. gRPC is fast' },
      // Should not warn when incorrect term is used as a part of another word
      { text: 'Your javascriptish code' },
      { text: 'javascriptish' },
      { text: 'Your uberjavascript code' },
      { text: 'uberjavascript' },
      // Should not warn when incorrect term is used as a part of a hyphenates word
      { text: 'Install javascript-some-plugin here' },
      { text: 'javascript-some-plugin' },
      { text: 'Install some-plugin-javascript here' },
      { text: 'some-plugin-javascript' },
      { text: 'I think Internet Explorer 6 is the best browser!' },
      // Should ignore `http` in the middle of a word
      { text: 'We should all use XMLHttpRequest everywhere' },
      // Filenames with .yaml extensions are valid
      { text: 'foo.yaml' },
      // Filenames with `yaml` inside are valid
      { text: 'foo-yaml.txt' },
      { text: 'foo_yaml.txt' },
      { text: 'foo-yaml-bar.txt' },
      { text: 'foo_yaml_bar.txt' },
      { text: 'fooyaml.txt' },
      { text: 'fooyaml.txt' },
    ],
    invalid: [
      {
        // https://github.com/sapegin/textlint-rule-terminology/discussions/71
        text: `A Github\n`,
        output: `A GitHub\n`,
        errors: [
          {
            message: 'Incorrect term: “Github”, use “GitHub” instead',
          },
        ],
      },
      {
        // One word
        text: 'My Javascript is good too',
        output: 'My JavaScript is good too',
        errors: [
          {
            message: 'Incorrect term: “Javascript”, use “JavaScript” instead',
          },
        ],
      },
      {
        // One word
        text: 'My Internet is good',
        output: 'My internet is good',
        errors: [
          {
            message: 'Incorrect term: “Internet”, use “internet” instead',
          },
        ],
      },
      {
        // Singular
        text: 'My bug-fix is good',
        output: 'My bugfix is good',
        errors: [
          {
            message: 'Incorrect term: “bug-fix”, use “bugfix” instead',
          },
        ],
      },
      {
        // Plural
        text: 'My bug-fixes are good',
        output: 'My bugfixes are good',
        errors: [
          {
            message: 'Incorrect term: “bug-fixes”, use “bugfixes” instead',
          },
        ],
      },
      {
        // Keep formatting
        text: 'My **Javascript** is good',
        output: 'My **JavaScript** is good',
        errors: [
          {
            message: 'Incorrect term: “Javascript”, use “JavaScript” instead',
          },
        ],
      },
      {
        // Several words, keep suffix
        text: 'Write change logs about source-maps',
        output: 'Write changelogs about source maps',
        errors: [
          {
            message: 'Incorrect term: “change logs”, use “changelogs” instead',
          },
          {
            message: 'Incorrect term: “source-maps”, use “source maps” instead',
          },
        ],
      },
      {
        // yaml -> YAML
        text: 'yaml files',
        output: 'YAML files',
        errors: [
          {
            message: 'Incorrect term: “yaml”, use “YAML” instead',
          },
        ],
      },
      {
        // Capitalizing a term like gRPC at the beginning of a sentence would
        // produce GRPC, so the wrong spelling must not pass there
        text: 'GRPC is fast',
        output: 'gRPC is fast',
        errors: [
          {
            message: 'Incorrect term: “GRPC”, use “gRPC” instead',
          },
        ],
      },
      {
        text: 'It is fast. GRPC is fast',
        output: 'It is fast. gRPC is fast',
        errors: [
          {
            message: 'Incorrect term: “GRPC”, use “gRPC” instead',
          },
        ],
      },
      {
        text: 'IOS is good',
        output: 'iOS is good',
        errors: [
          {
            message: 'Incorrect term: “IOS”, use “iOS” instead',
          },
        ],
      },
      {
        // The suggestion keeps the term's own case at the beginning of a sentence
        text: 'Ios is good',
        output: 'iOS is good',
        errors: [
          {
            message: 'Incorrect term: “Ios”, use “iOS” instead',
          },
        ],
      },
      {
        // A multi-word term with a lowercase first word is still capitalized at
        // the beginning of a sentence
        text: 'An URL is here',
        output: 'A URL is here',
        errors: [
          {
            message: 'Incorrect term: “An URL”, use “A URL” instead',
          },
        ],
      },
    ],
  });

  tester.run(
    'textlint-rule-terminology',
    {
      rules: [
        {
          ruleId: 'terminology',
          rule,
          options: {
            defaultTerms: true,
            terms: ['wordpress'],
          },
        },
      ],
    },
    {
      valid: [
        {
          text: 'This wordpress word is OK',
        },
        {
          // A lowercase term may still be capitalized at the beginning of a
          // sentence
          text: 'Wordpress is OK',
        },
      ],
      invalid: [
        {
          // Replace default
          text: 'My WordPress is good too',
          output: 'My wordpress is good too',
          errors: [
            {
              message: 'Incorrect term: “WordPress”, use “wordpress” instead',
            },
          ],
        },
      ],
    }
  );
});
