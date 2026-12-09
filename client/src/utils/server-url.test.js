import rebaseServerUrl from './server-url';

describe('rebaseServerUrl', () => {
  test('rebases server resource paths to the active public URL', () => {
    const serverUrl = 'https://boards.example.com/attachments/1/download/file.txt';

    expect(rebaseServerUrl(serverUrl, 'attachments', 'https://client.example.com/boards')).toBe('https://client.example.com/boards/attachments/1/download/file.txt');
  });

  test('preserves the resource query and fragment', () => {
    const serverUrl = 'https://boards.example.com/base/exports/1/board.zip?download=true#file';

    expect(rebaseServerUrl(serverUrl, 'exports', 'https://client.example.com/boards/')).toBe('https://client.example.com/boards/exports/1/board.zip?download=true#file');
  });

  test('leaves unrelated URLs unchanged', () => {
    const url = 'https://cdn.example.com/attachments/1/file.txt';

    expect(rebaseServerUrl(url, 'exports', 'https://client.example.com')).toBe(url);
  });
});
