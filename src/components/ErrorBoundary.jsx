import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import Button from './ui/Button.jsx';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorId: null, message: '' };
  }

  static getDerivedStateFromError(error) {
    const errorId = `ERR-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    return {
      hasError: true,
      errorId,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error, info) {
    console.error('Route ErrorBoundary caught:', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorId: null, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-xl mx-auto my-12 px-4">
          <div className="glass-card rounded-2xl p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#FEE2E2] dark:bg-[#450A0A] text-[#991B1B] dark:text-[#FCA5A5] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#292524] dark:text-[#FAFAF9]">
                Something went wrong
              </h2>
              <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
                {this.state.message}
              </p>
              <p className="text-xs font-mono text-[#57534E] dark:text-[#A8A29E] mt-2">
                Support Error ID: {this.state.errorId}
              </p>
            </div>
            <div className="flex justify-center gap-3">
              <Button onClick={this.handleReset}>
                <RefreshCw className="w-4 h-4" />
                Try again
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
