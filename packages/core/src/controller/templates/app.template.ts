const PLACEHOLDER_REGEX = /<!--SSR-(APP|STYLES|STATE|ROUTES)-->/g;

type PlaceholderKey = 'APP' | 'STYLES' | 'STATE' | 'ROUTES';

export class AppTemplate {
  private parts: Partial<Record<PlaceholderKey, string>> = {};
  private segments: string[];

  constructor(
    private _value: string,
    segments?: string[],
  ) {
    this.segments = segments ?? _value.split(PLACEHOLDER_REGEX);
  }

  clone(): AppTemplate {
    return new AppTemplate(this._value, this.segments);
  }

  get value(): string {
    return this._value;
  }

  set value(next: string) {
    this._value = next;
    this.segments = next.split(PLACEHOLDER_REGEX);
  }

  set app(data: string) {
    this.parts.APP = data;
  }

  set styles(data: string) {
    this.parts.STYLES = data;
  }

  set state(data: string) {
    this.parts.STATE = data;
  }

  set routes(data: string) {
    this.parts.ROUTES = data;
  }

  render(): string {
    const segments = this.segments;
    let result = segments[0] ?? '';

    for (let i = 1; i < segments.length; i += 2) {
      const key = segments[i] as PlaceholderKey;
      result += this.parts[key] ?? `<!--SSR-${key}-->`;
      result += segments[i + 1] ?? '';
    }

    return result;
  }
}
