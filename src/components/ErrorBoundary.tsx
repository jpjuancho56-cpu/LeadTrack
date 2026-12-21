import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let readable = 'Ocurrió un error inesperado al cargar los datos.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed.error && parsed.error.includes('permissions')) {
        readable = 'No tenés permisos suficientes para realizar esta operación en la base de datos.';
      } else if (parsed.error) {
        readable = parsed.error;
      }
    } catch {
      if (error.message) readable = error.message;
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary caught:', error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            backgroundColor: '#07090b',
            color: '#edf2f6',
          }}
        >
          <div
            style={{
              maxWidth: '460px',
              width: '100%',
              background: '#0d1115',
              border: '1px solid #26313b',
              borderRadius: '12px',
              padding: '28px',
            }}
          >
            <h1 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '10px' }}>
              No se pudo continuar
            </h1>
            <p style={{ fontSize: '14px', color: '#98a6b3', lineHeight: 1.5, marginBottom: '20px' }}>
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              style={{
                background: '#38bdf8',
                color: '#07090b',
                border: 'none',
                borderRadius: '8px',
                padding: '10px 18px',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Recargar aplicación
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
