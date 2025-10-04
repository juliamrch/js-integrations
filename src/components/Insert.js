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

const IMAGE_URL = 'https://img.ly/static/ubq_samples/sample_1.jpg';
const steps = [
  'Initialize CreativeEngine at the top of your React application.',
  'Create a scene and a page to host your elements.',
  'Insert elements (image, text) with the `engine.block.*` helpers.',
  'Export the cropped image to verify the output.'
];

function Insert() {
  const [status, setStatus] = useState('Initializing CreativeEngine...');
  const [isReady, setIsReady] = useState(false);
  const [previewURL, setPreviewURL] = useState(null);
  const [textValue, setTextValue] = useState('');
  const engineRef = useRef(null);
  const pageRef = useRef(null);
  const insertIndexRef = useRef(0);
  const previewURLRef = useRef(null);
  const latestImageBlockRef = useRef(null);
  const flipStateRef = useRef(false);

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
        setStatus('CreativeEngine ready. Insert content to build your scene.');
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        setStatus(`Initialization failed: ${message}`);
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
      latestImageBlockRef.current = null;
      flipStateRef.current = false;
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
    engine.block.setString(imageFill, 'fill/image/imageFileURI', IMAGE_URL);
    engine.block.setFill(imageBlock, imageFill);
    engine.block.setFloat(imageBlock, 'position/x', 120 + offset);
    engine.block.setFloat(imageBlock, 'position/y', 140 + offset);
    engine.block.setWidth(imageBlock, 360);
    engine.block.setHeight(imageBlock, 360);
    engine.block.appendChild(page, imageBlock);

    const imageNodes = engine.block.findByKind('image');
    insertIndexRef.current += 1;
    if (imageNodes.length > 0) {
      const block = imageNodes[imageNodes.length - 1];
      try {
        engine.block.setFloat(block, 'crop/x', 50);
        engine.block.setFloat(block, 'crop/y', 50);
        engine.block.setFloat(block, 'crop/width', 200);
        engine.block.setFloat(block, 'crop/height', 200);
      } catch (error) {
        console.warn('Could not apply crop demo:', error);
      }
    }

    latestImageBlockRef.current = imageBlock;
    flipStateRef.current = false;
    try {
      engine.block.setBool(imageBlock, 'flip/horizontal', false);
    } catch (error) {
      console.warn('Could not reset flip state:', error);
    }
    setStatus('Cropped image inserted. Use rotate/flip controls or export the result.');
  }, []);

  const handleTextChange = useCallback((event) => {
    setTextValue(event.target.value);
  }, []);

  const resolveLatestGraphic = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) {
      return null;
    }
    let block = latestImageBlockRef.current;
    if (block) {
      return block;
    }
    const graphicNodes = engine.block.findByKind('graphic');
    if (graphicNodes.length > 0) {
      block = graphicNodes[graphicNodes.length - 1];
    } else {
      const imageNodes = engine.block.findByKind('image');
      block = imageNodes[imageNodes.length - 1];
    }
    if (block && block !== latestImageBlockRef.current) {
      flipStateRef.current = false;
    }
    latestImageBlockRef.current = block ?? null;
    return block ?? null;
  }, []);

  const rotateImage = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) {
      return;
    }
    const block = resolveLatestGraphic();
    if (!block) {
      setStatus('Insert an image before rotating it.');
      return;
    }
    try {
      const increment = Math.PI / 2;
      const currentRotation = engine.block.getFloat(block, 'rotation');
      const nextRotation = Number.isFinite(currentRotation)
        ? currentRotation + increment
        : increment;
      engine.block.setFloat(block, 'rotation', nextRotation);

      try {
        const currentCropRotation = engine.block.getFloat(block, 'crop/rotation');
        const nextCropRotation = Number.isFinite(currentCropRotation)
          ? currentCropRotation + increment
          : increment;
        engine.block.setFloat(block, 'crop/rotation', nextCropRotation);
      } catch (cropError) {
        console.warn('Unable to rotate crop region:', cropError);
      }
      setStatus('Image rotated by 90° increments.');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setStatus(`Rotation failed: ${message}`);
    }
  }, [resolveLatestGraphic]);

  const flipImage = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) {
      return;
    }
    const block = resolveLatestGraphic();
    if (!block) {
      setStatus('Insert an image before flipping it.');
      return;
    }
    try {
      if (block !== latestImageBlockRef.current) {
        flipStateRef.current = false;
        latestImageBlockRef.current = block;
      }
      flipStateRef.current = !flipStateRef.current;
      engine.block.setBool(block, 'flip/horizontal', flipStateRef.current);
      setStatus('Image flipped horizontally.');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setStatus(`Flip failed: ${message}`);
    }
  }, [resolveLatestGraphic]);

  const insertText = useCallback(() => {
    const engine = engineRef.current;
    const page = pageRef.current;
    if (!engine || !page) {
      return;
    }

    const textBlock = engine.block.create('text');
    const content = textValue.trim() || 'Generated text';
    engine.block.setString(textBlock, 'text/text', content);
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

    setStatus(`Text added to the scene: "${content}".`);
  }, [textValue]);

  const exportScene = useCallback(async () => {
    const engine = engineRef.current;
    let latestImageBlock = latestImageBlockRef.current;
    if (!engine) {
      return;
    }

    if (!latestImageBlock) {
      latestImageBlock = resolveLatestGraphic();
    }

    if (!latestImageBlock) {
      setStatus('No image to export. Insert an image first.');
      return;
    }

    try {
      setStatus('Exporting image...');
      const blob = await engine.block.export(latestImageBlock, 'image/png');
      if (previewURLRef.current) {
        URL.revokeObjectURL(previewURLRef.current);
        previewURLRef.current = null;
      }
      const url = URL.createObjectURL(blob);
      previewURLRef.current = url;
      setPreviewURL(url);
      setStatus('Export finished. Preview or download the cropped image.');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setStatus(`Export failed: ${message}`);
    }
  }, [resolveLatestGraphic]);

  const downloadPreview = useCallback(() => {
    if (!previewURLRef.current) {
      return;
    }

    const link = document.createElement('a');
    link.href = previewURLRef.current;
    link.download = 'cropped-image.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, []);

  return (
    <div className="App">
      <main className="App-main">
        <h1>Insert CreativeEngine Tutorial</h1>
        <p>
          This tutorial shows how to dynamically insert content into a CreativeEngine
          scene and export the result.
        </p>
        <ol>
          {steps.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
        <section className="App-preview">
          <h2>Original image</h2>
          <img src={IMAGE_URL} alt="Uncropped original image" />
        </section>
        <div className="App-input">
          <label htmlFor="insert-text-input">Text to insert</label>
          <input
            id="insert-text-input"
            type="text"
            value={textValue}
            onChange={handleTextChange}
            placeholder="Type the text you want to add"
            disabled={!isReady}
          />
        </div>
        <div className="App-actions">
          <button onClick={insertImage} disabled={!isReady}>
            Insert image
          </button>
          <button onClick={rotateImage} disabled={!isReady}>
            Rotate 90°
          </button>
          <button onClick={flipImage} disabled={!isReady}>
            Flip horizontally
          </button>
          <button onClick={insertText} disabled={!isReady}>
            Insert text
          </button>
          <button onClick={exportScene} disabled={!isReady}>
            Export image
          </button>
          <button onClick={downloadPreview} disabled={!previewURL}>
            Download image
          </button>
        </div>
        <section className="App-status">
          <h2>Runtime status</h2>
          <p>{status}</p>
        </section>
        {previewURL && (
          <section className="App-preview">
            <h2>Cropped image preview</h2>
            <img src={previewURL} alt="Preview of the exported cropped image" />
          </section>
        )}
      </main>
    </div>
  );
}

export default Insert;
