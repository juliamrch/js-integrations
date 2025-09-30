import { useEffect, useState } from 'react';
import '../App.css';
import CreativeEngine from 'https://cdn.img.ly/packages/imgly/cesdk-engine/1.60.0/index.js';

const config = {
    license: 'YOUR_LICENSE_KEY',
    baseURL: 'https://cdn.img.ly/packages/imgly/cesdk-engine/1.60.0/assets',
    headless: true // 👈 Required flag for Headless Mode
  };
  
  const steps = [
    (
      <>
        Generate a new React application with{' '}
        <code className="inline-code">npx create-react-app headless-demo</code>{' '}
        (add{' '}
        <code className="inline-code">--template typescript</code> if you prefer TS).
      </>
    ),
    'Install IMG.LY CreativeEngine or copy the files from this sample.',
    (
      <>
        Call <code className="inline-code">CreativeEngine.init</code> inside a React
        {' '}component <code className="inline-code">useEffect</code> hook and be sure to
        dispose it when the component unmounts.
      </>
    ),
    (
      <>
        Run <code className="inline-code">npm start</code> and open the app to trigger the
        headless render.
      </>
    )
  ];

function Headless() {
    const [engineStatus, setEngineStatus] = useState('Initializing headless CreativeEngine…');
  
    useEffect(() => {
      let engine;
      let cancelled = false;
  
      async function runHeadlessExport() {
        try {
          engine = await CreativeEngine.init(config);
          if (cancelled) {
            engine.dispose();
            return;
          }
  
          setEngineStatus('Engine ready — composing the scene.');
          const scene = engine.scene.create();
          const page = engine.block.create('page');
          engine.block.setWidth(page, 800);
          engine.block.setHeight(page, 600);
          engine.block.appendChild(scene, page);
  
          const imageBlock = engine.block.create('graphic');
          engine.block.setShape(imageBlock, engine.block.createShape('rect'));
          const imageFill = engine.block.createFill('image');
          engine.block.setString(
            imageFill,
            'fill/image/imageFileURI',
            'https://img.ly/static/ubq_samples/sample_1.jpg'
          );
          engine.block.setFill(imageBlock, imageFill);
          engine.block.setFloat(imageBlock, 'position/x', 100);
          engine.block.setFloat(imageBlock, 'position/y', 100);
          engine.block.setWidth(imageBlock, 300);
          engine.block.setHeight(imageBlock, 300);
          engine.block.appendChild(page, imageBlock);
  
          const textBlock = engine.block.create('text');
          engine.block.setString(textBlock, 'text/text', 'Hello from Headless Mode!');
          engine.block.setFloat(textBlock, 'position/x', 100);
          engine.block.setFloat(textBlock, 'position/y', 450);
          engine.block.setWidth(textBlock, 600);
          engine.block.appendChild(page, textBlock);
  
          setEngineStatus('Scene ready — exporting PNG…');
  
          const blob = await engine.block.export(page, 'image/png');
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = 'headless-output.png';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
          setEngineStatus('Export complete. Check your downloads for `headless-output.png`.');
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          setEngineStatus(`Engine failed: ${message}`);
        }
      }
  
      runHeadlessExport();
  
      return () => {
        cancelled = true;
        if (engine) {
          engine.dispose();
        }
      };
    }, []);
  
    return (
      <div className="App">
        <main className="App-main">
          <h1>Headless CreativeEngine Tutorial</h1>
          <p>Follow these steps to recreate the demo from scratch:</p>
          <ol>
            {steps.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
          <section className="App-status">
            <h2>Runtime status</h2>
            <p>{engineStatus}</p>
          </section>
        </main>
      </div>
    );
  }
  
  export default Headless;
  