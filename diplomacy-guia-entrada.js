if (window.top === window && new URLSearchParams(location.search).get('yara') === 'piloto') {
  document.getElementById('dg-entry')?.removeAttribute('hidden');
}