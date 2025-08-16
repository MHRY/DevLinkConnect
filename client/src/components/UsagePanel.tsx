import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Download, DollarSign, Zap, BarChart3 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface UsageData {
  period: {
    start: number;
    end: number;
  };
  byModel: Array<{
    model: string;
    total_prompt_tokens: number;
    total_completion_tokens: number;
    total_tokens: number;
    total_cost_usd: number;
    request_count: number;
  }>;
  total: {
    total_tokens: number;
    total_cost_usd: number;
    total_requests: number;
  };
  formatted: {
    totalCost: string;
    totalTokens: string;
  };
}

interface UsagePanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function UsagePanel({ isOpen, onClose }: UsagePanelProps) {
  const [usage, setUsage] = useState<UsageData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      fetchUsageData();
    }
  }, [isOpen]);

  const fetchUsageData = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/usage/summary', {
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to fetch usage data');
      }

      const data = await response.json();
      setUsage(data);
    } catch (error: any) {
      console.error('Usage fetch error:', error);
      toast({
        title: 'Error',
        description: 'Failed to load usage data',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const exportToCSV = () => {
    if (!usage) return;

    const csvContent = [
      ['Model', 'Requests', 'Prompt Tokens', 'Completion Tokens', 'Total Tokens', 'Cost (USD)'],
      ...usage.byModel.map(item => [
        item.model,
        item.request_count.toString(),
        item.total_prompt_tokens.toString(),
        item.total_completion_tokens.toString(),
        item.total_tokens.toString(),
        item.total_cost_usd.toFixed(4),
      ]),
      [],
      ['Total', usage.total.total_requests.toString(), '', '', usage.total.total_tokens.toString(), usage.total.total_cost_usd.toFixed(4)],
    ].map(row => row.join(',')).join('\\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `usage-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast({
      title: 'Success',
      description: 'Usage data exported to CSV',
    });
  };

  const getModelColor = (model: string) => {
    const colors = {
      'gpt-4o': 'bg-blue-500',
      'gpt-4o-mini': 'bg-green-500',
      'o1-mini': 'bg-purple-500',
      'o3-mini': 'bg-orange-500',
      'tts-1': 'bg-pink-500',
      'tts-1-hd': 'bg-red-500',
    };
    return colors[model as keyof typeof colors] || 'bg-gray-500';
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  };

  if (!isOpen) return null;

  return (
    <div className=\"fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4\">
      <Card className=\"w-full max-w-4xl max-h-[90vh] bg-gray-900 border-gray-700 overflow-hidden\">
        <CardHeader className=\"flex flex-row items-center justify-between space-y-0 pb-4\">
          <div>
            <CardTitle className=\"text-xl font-bold text-white flex items-center gap-2\">
              <BarChart3 className=\"w-5 h-5\" />
              Usage Summary
            </CardTitle>
            {usage && (
              <p className=\"text-sm text-gray-400 mt-1\">
                {formatDate(usage.period.start)} - {formatDate(usage.period.end)}
              </p>
            )}
          </div>
          <div className=\"flex items-center gap-2\">
            <Button
              variant=\"outline\"
              size=\"sm\"
              onClick={exportToCSV}
              disabled={!usage || isLoading}
              className=\"bg-gray-800 border-gray-600 text-white hover:bg-gray-700\"
              data-testid=\"button-export-csv\"
            >
              <Download className=\"w-4 h-4 mr-2\" />
              Export CSV
            </Button>
            <Button
              variant=\"ghost\"
              size=\"sm\"
              onClick={onClose}
              className=\"text-gray-400 hover:text-white\"
              data-testid=\"button-close-usage\"
            >
              ✕
            </Button>
          </div>
        </CardHeader>
        
        <CardContent className=\"space-y-6 overflow-y-auto max-h-[70vh]\">
          {isLoading ? (
            <div className=\"flex items-center justify-center py-8\">
              <div className=\"animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500\"></div>
            </div>
          ) : usage ? (
            <>
              {/* Summary Cards */}
              <div className=\"grid grid-cols-1 md:grid-cols-3 gap-4\">
                <Card className=\"bg-gray-800 border-gray-700\">
                  <CardContent className=\"p-4 flex items-center gap-3\">
                    <div className=\"p-2 bg-blue-600 rounded-lg\">
                      <Zap className=\"w-5 h-5 text-white\" />
                    </div>
                    <div>
                      <p className=\"text-sm text-gray-400\">Total Tokens</p>
                      <p className=\"text-xl font-bold text-white\" data-testid=\"text-total-tokens-summary\">
                        {usage.formatted.totalTokens}
                      </p>
                    </div>
                  </CardContent>
                </Card>
                
                <Card className=\"bg-gray-800 border-gray-700\">
                  <CardContent className=\"p-4 flex items-center gap-3\">
                    <div className=\"p-2 bg-green-600 rounded-lg\">
                      <DollarSign className=\"w-5 h-5 text-white\" />
                    </div>
                    <div>
                      <p className=\"text-sm text-gray-400\">Total Cost</p>
                      <p className=\"text-xl font-bold text-white\" data-testid=\"text-total-cost-summary\">
                        {usage.formatted.totalCost}
                      </p>
                    </div>
                  </CardContent>
                </Card>
                
                <Card className=\"bg-gray-800 border-gray-700\">
                  <CardContent className=\"p-4 flex items-center gap-3\">
                    <div className=\"p-2 bg-purple-600 rounded-lg\">
                      <BarChart3 className=\"w-5 h-5 text-white\" />
                    </div>
                    <div>
                      <p className=\"text-sm text-gray-400\">Requests</p>
                      <p className=\"text-xl font-bold text-white\" data-testid=\"text-total-requests\">
                        {usage.total.total_requests}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* By Model Breakdown */}
              <div>
                <h3 className=\"text-lg font-semibold text-white mb-4\">Usage by Model</h3>
                <div className=\"space-y-3\">
                  {usage.byModel.map((model, index) => {
                    const percentage = usage.total.total_cost_usd > 0 
                      ? (model.total_cost_usd / usage.total.total_cost_usd) * 100 
                      : 0;
                    
                    return (
                      <Card key={model.model} className=\"bg-gray-800 border-gray-700\">
                        <CardContent className=\"p-4\">
                          <div className=\"flex items-center justify-between mb-2\">
                            <div className=\"flex items-center gap-2\">
                              <div className={`w-3 h-3 rounded-full ${getModelColor(model.model)}`}></div>
                              <span className=\"font-medium text-white\">{model.model}</span>
                              <Badge variant=\"secondary\" className=\"bg-gray-700 text-gray-300\">
                                {model.request_count} requests
                              </Badge>
                            </div>
                            <span className=\"text-green-400 font-medium\">
                              ${model.total_cost_usd.toFixed(4)}
                            </span>
                          </div>
                          
                          <Progress 
                            value={percentage} 
                            className=\"h-2 mb-2\" 
                            data-testid={`progress-${model.model}`}
                          />
                          
                          <div className=\"flex justify-between text-sm text-gray-400\">
                            <span>{model.total_tokens.toLocaleString()} tokens</span>
                            <span>{percentage.toFixed(1)}% of total cost</span>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className=\"text-center py-8 text-gray-400\">
              No usage data available for this period.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}