import { useCallback, useEffect, useRef, useState } from 'react';
import '../App.css';

let creativeEnginePromise = null;

function loadCreativeEngine() {
  if (!creativeEnginePromise) {
    creativeEnginePromise = import(/* webpackIgnore: true */ 'https://cdn.img.ly/packages/imgly/cesdk-engine/1.60.0/index.js').then((module) => module.default || module);
  }
  return creativeEnginePromise;
}

const config = {
  license: '2DioKIdlbreg8B0Vu1VB6WwzVgshRoAVaAWTvgls2vCR_9tHkx4kZDEmH7ShB_fm',
  baseURL: 'https://cdn.img.ly/packages/imgly/cesdk-engine/1.60.0/assets',
  headless: true
};

const steps = [
  'Initialisez CreativeEngine en tete de votre application React.',
  'Creez une scene et une page pour recevoir les elements.',
  'Inserez des elements (image, texte) avec les methodes `engine.block.*`.',
  'Exportez la page pour verifier le rendu de la scene.'
];

function Insert() {
  const [status, setStatus] = useState('Initialisation de CreativeEngine...');
  const [isReady, setIsReady] = useState(false);
  const [previewURL, setPreviewURL] = useState(null);
  const engineRef = useRef(null);
  const pageRef = useRef(null);
  const insertIndexRef = useRef(0);
  const previewURLRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function bootstrapEngine() {
      try {
        const CreativeEngine = await loadCreativeEngine();
        const engine = await CreativeEngine.init(config);
        if (cancelled) {
          engine.dispose();
          return;
        }

        const scene = engine.scene.create();
        const page = engine.block.create('page');
        engine.block.setWidth(page, 1200);
        engine.block.setHeight(page, 630);
        engine.block.appendChild(scene, page);

        engineRef.current = engine;
        pageRef.current = page;
        setIsReady(true);
        setStatus('CreativeEngine pret. Inserez du contenu pour construire votre scene.');
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        setStatus(`Echec de l'initialisation : ${message}`);
      }
    }

    bootstrapEngine();

    return () => {
      cancelled = true;
      if (previewURLRef.current) {
        URL.revokeObjectURL(previewURLRef.current);
        previewURLRef.current = null;
      }
      if (engineRef.current) {
        engineRef.current.dispose();
        engineRef.current = null;
      }
      pageRef.current = null;
    };
  }, []);

  const insertImage = useCallback(() => {
    const engine = engineRef.current;
    const page = pageRef.current;
    if (!engine || !page) {
      return;
    }

    const offset = insertIndexRef.current * 40;
    const imageBlock = engine.block.create('graphic');
    engine.block.setShape(imageBlock, engine.block.createShape('rect'));
    const imageFill = engine.block.createFill('image');
    engine.block.setString(
      imageFill,
      'fill/image/imageFileURI',
      'https://img.ly/static/ubq_samples/sample_1.jpg'
    );
    engine.block.setFill(imageBlock, imageFill);
    engine.block.setFloat(imageBlock, 'position/x', 120 + offset);
    engine.block.setFloat(imageBlock, 'position/y', 140 + offset);
    engine.block.setWidth(imageBlock, 360);
    engine.block.setHeight(imageBlock, 360);
    engine.block.appendChild(page, imageBlock);

    insertIndexRef.current += 1;
    setStatus("Image inseree. Ajoutez-en d'autres ou exportez la scene.");
  }, []);

  const insertText = useCallback(() => {
    const engine = engineRef.current;
    const page = pageRef.current;
    if (!engine || !page) {
      return;
    }

    const textBlock = engine.block.create('text');
    engine.block.setString(textBlock, 'text/text', 'Titre insere automatiquement');
    engine.block.setFloat(textBlock, 'position/x', 160);
    engine.block.setFloat(textBlock, 'position/y', 540);
    engine.block.setFloat(textBlock, 'text/fontSize', 72);
    engine.block.setWidth(textBlock, 880);

    const textFill = engine.block.createFill('color');
    let colorApplied = false;
    if (typeof engine.block.setColor === 'function') {
      try {
        engine.block.setColor(textFill, 'fill/color/value', { r: 1, g: 1, b: 1, a: 1 });
        colorApplied = true;
      } catch (error) {
        console.warn('Failed to set color via setColor', error);
      }
    }
    if (!colorApplied) {
      try {
        engine.block.setFloat(textFill, 'fill/color/value/components/0', 1);
        engine.block.setFloat(textFill, 'fill/color/value/components/1', 1);
        engine.block.setFloat(textFill, 'fill/color/value/components/2', 1);
        engine.block.setFloat(textFill, 'fill/color/value/components/3', 1);
        colorApplied = true;
      } catch (error) {
        console.warn('Failed to set color via components', error);
      }
    }
    engine.block.setFill(textBlock, textFill);

    engine.block.appendChild(page, textBlock);

    setStatus('Texte ajoute a la scene.');
  }, []);

  const exportScene = useCallback(async () => {
    const engine = engineRef.current;
    const page = pageRef.current;
    if (!engine || !page) {
      return;
    }

    try {
      setStatus('Export de la scene en cours...');
      const blob = await engine.block.export(page, 'image/png');
      if (previewURLRef.current) {
        URL.revokeObjectURL(previewURLRef.current);
        previewURLRef.current = null;
      }
      const url = URL.createObjectURL(blob);
      previewURLRef.current = url;
      setPreviewURL(url);
      setStatus("Export termine. Previsualisez ou telechargez l'image.");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setStatus(`Echec de l'export : ${message}`);
    }
  }, []);

  const downloadPreview = useCallback(() => {
    if (!previewURLRef.current) {
      return;
    }

    const link = document.createElement('a');
    link.href = previewURLRef.current;
    link.download = 'insert-scene.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, []);

  return (
    <div className="App">
      <main className="App-main">
        <h1>Insert CreativeEngine Tutorial</h1>
        <p>
          Ce tutoriel montre comment inserer dynamiquement du contenu dans une scene
          CreativeEngine, puis exporter le resultat.
        </p>
        <ol>
          {steps.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
        <div className="App-actions">
          <button onClick={insertImage} disabled={!isReady}>
            Inserer une image
          </button>
          <button onClick={insertText} disabled={!isReady}>
            Inserer du texte
          </button>
          <button onClick={exportScene} disabled={!isReady}>
            Exporter la scene
          </button>
          <button onClick={downloadPreview} disabled={!previewURL}>
            Telecharger le PNG
          </button>
        </div>
        <section className="App-status">
          <h2>Statut runtime</h2>
          <p>{status}</p>
        </section>
        {previewURL && (
          <section className="App-preview">
            <h2>Previsualisation</h2>
            <img src={previewURL} alt="Previsualisation de la scene exportee" />
          </section>
        )}
      </main>
    </div>
  );
}

export default Insert;
