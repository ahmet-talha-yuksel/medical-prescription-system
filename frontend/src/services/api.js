/*
 * api.js
 *
 * Frontend ile backend arasındaki HTTP iletişimini yönetir.
 * GET, POST, PUT, PATCH ve DELETE isteklerini gerçekleştirir.
 * Gönderilen verileri JSON formatına dönüştürür.
 * Backend yanıtlarını işler ve oluşan hataları
 * ilgili servis katmanına iletir.
 * JWT token'ını okuyarak HTTP isteklerine ekler.
 */

async function request(method, path, body) {
  const options = {
    method,
    headers: { Accept: 'application/json' },
  };

  // Tarayıcıda saklanan JWT token'ını alıyoruz.
  const token = localStorage.getItem('token');

  // Kullanıcı giriş yapmışsa token'ı HTTP isteğine ekliyoruz.
  if (token) {
    options.headers.Authorization = `Bearer ${token}`;
  }

  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`/api${path}`, options);

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type');
  const data = contentType?.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    const error = new Error(
      data?.message ?? 'The request could not be completed.'
    );
    error.status = response.status;
    throw error;
  }

  return data;
}

const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  patch: (path, body) => request('PATCH', path, body),
  delete: (path) => request('DELETE', path),
};

export default api;