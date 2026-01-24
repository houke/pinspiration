import { useState, useCallback, useEffect } from 'react';
import { BoardInput } from './components/BoardInput';
import { InspireButton } from './components/InspireButton';
import { PinCard } from './components/PinCard';
import { LoadingAnimation } from './components/LoadingAnimation';
import { fetchPinterestBoard, getRandomPin, type Pin } from './services/pinterest';
import './App.css';

// Cache for fetched boards to avoid refetching
const boardCache = new Map<string, { pins: Pin[]; boardTitle: string; timestamp: number }>();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

function App() {
  const [boardUrl, setBoardUrl] = useState('');
  const [pins, setPins] = useState<Pin[]>([]);
  const [currentPin, setCurrentPin] = useState<Pin | null>(null);
  const [boardTitle, setBoardTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [isDeepLoading, setIsDeepLoading] = useState(false);
  const [error, setError] = useState('');

  const mergePins = useCallback((newPins: Pin[]) => {
    setPins(prev => {
      const existingUrls = new Set(prev.map(p => p.imageUrl));
      const uniqueNew = newPins.filter(p => !existingUrls.has(p.imageUrl));
      if (uniqueNew.length === 0) return prev;
      return [...prev, ...uniqueNew];
    });
  }, []);

  // Prefetch board when URL looks valid (smart loading optimization)
  useEffect(() => {
    const trimmedUrl = boardUrl.trim();
    if (trimmedUrl.includes('pinterest.com/') && trimmedUrl.split('/').length >= 4) {
      const cached = boardCache.get(trimmedUrl);
      if (!cached || Date.now() - cached.timestamp > CACHE_DURATION) {
        // Prefetch in background (RSS only for quick prefetch)
        fetchPinterestBoard(trimmedUrl).then(result => {
          if (!result.error && result.pins.length > 0) {
            boardCache.set(trimmedUrl, {
              pins: result.pins,
              boardTitle: result.boardTitle,
              timestamp: Date.now()
            });
          }
        });
      }
    }
  }, [boardUrl]);

  const handleInspire = useCallback(async () => {
    // If we already have pins, just show a random one
    if (pins.length > 0) {
      const randomPin = getRandomPin(pins);
      setCurrentPin(randomPin);
      return;
    }

    // Otherwise, fetch the board first
    if (!boardUrl.trim()) {
      setError('Please enter a Pinterest board URL');
      return;
    }

    setLoading(true);
    setIsDeepLoading(true);
    setError('');
    setCurrentPin(null);

    // Initial fetch (RSS + start background deep fetch)
    const result = await fetchPinterestBoard(boardUrl.trim(), (deepPins) => {
      mergePins(deepPins);
      setIsDeepLoading(false);
    });

    if (result.error && result.pins.length === 0) {
      setError(result.error);
      setLoading(false);
      setIsDeepLoading(false);
      return;
    }

    setPins(result.pins);
    setBoardTitle(result.boardTitle);
    const randomPin = getRandomPin(result.pins);
    setCurrentPin(randomPin);
    setLoading(false);

    // Cache the result
    boardCache.set(boardUrl.trim(), {
      pins: result.pins,
      boardTitle: result.boardTitle,
      timestamp: Date.now()
    });
  }, [boardUrl, pins, mergePins]);

  const handleNewPin = useCallback(() => {
    // If we only have RSS pins (~25), try deep fetching again in background
    if (pins.length <= 25 && !isDeepLoading && boardUrl) {
      setIsDeepLoading(true);
      fetchPinterestBoard(boardUrl, (deepPins) => {
        mergePins(deepPins);
        setIsDeepLoading(false);
      }).then((result) => {
         // If we got new pins from the main result (fallback logic), merge them too
         if (result.pins.length > pins.length) {
            mergePins(result.pins);
         }
         setIsDeepLoading(false);
      });
    }
    
    const randomPin = getRandomPin(pins);
    setCurrentPin(randomPin);
  }, [pins, isDeepLoading, boardUrl, mergePins]);

  const handleUrlChange = (url: string) => {
    setBoardUrl(url);
    // Reset state when URL changes
    if (pins.length > 0) {
      setPins([]);
      setCurrentPin(null);
      setBoardTitle('');
    }
    setError('');
  };

  return (
    <div className="app">
      <div className="background">
        <div className="gradient-orb gradient-orb-1"></div>
        <div className="gradient-orb gradient-orb-2"></div>
        <div className="gradient-orb gradient-orb-3"></div>
      </div>

      <main className="main-content">
        <header className="header">
          <h1 className="title">
            <span className="title-icon">📌</span>
            Pinspiration
          </h1>
          <p className="subtitle">
            Discover a random pin from any public Pinterest board
          </p>
        </header>

        <section className="input-section">
          <BoardInput
            value={boardUrl}
            onChange={handleUrlChange}
            onSubmit={handleInspire}
            disabled={loading}
            error={error}
          />
        </section>

        <section className="action-section">
          <InspireButton
            onClick={handleInspire}
            loading={loading}
            disabled={!boardUrl.trim()}
          />
          {pins.length > 0 && (
            <p className={`pins-count ${isDeepLoading ? 'is-loading' : ''}`}>
              {pins.length} pins loaded from <strong>{boardTitle}</strong>
              {isDeepLoading && <span className="loading-dots">Finding more...</span>}
            </p>
          )}
        </section>

        {loading && (
          <section className="result-section">
            <LoadingAnimation />
          </section>
        )}

        {currentPin && !loading && (
          <section className="result-section">
            <PinCard pin={currentPin} onNewPin={handleNewPin} />
          </section>
        )}
      </main>

      <footer className="footer">
        <p>
          Pinspiration - Built with ❤️ using React & Tauri
        </p>
      </footer>
    </div>
  );
}

export default App;
