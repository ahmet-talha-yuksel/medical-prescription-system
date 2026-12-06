const api = {
  async get(path) {
    const response = await fetch(`/api${path}`, {
      headers: {
        Accept: 'application/json',
      },
    });

    const contentType = response.headers.get('content-type');
    const data = contentType?.includes('application/json')
      ? await response.json()
      : null;

    if (!response.ok) {
      const error = new Error(
        data?.message ?? 'Could not retrieve data from the server.'
      );

      error.status = response.status;
      throw error;
    }

    if (data === null) {
      throw new Error('The server did not return the expected JSON response.');
    }

    return data;
  },
};

export default api;